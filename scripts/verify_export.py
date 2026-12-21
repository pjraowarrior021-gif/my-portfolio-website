import argparse
import json
import os
import re
import sys
import tempfile
from playwright.sync_api import sync_playwright


def parse_rgb(color_str: str) -> tuple[int, int, int] | None:
    m = re.match(r"rgba?\((\d+),\s*(\d+),\s*(\d+)", color_str.strip())
    if not m:
        return None
    return int(m.group(1)), int(m.group(2)), int(m.group(3))


def luminance(rgb: tuple[int, int, int]) -> float:
    vals = []
    for c in rgb:
        s = c / 255.0
        vals.append(s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4)
    return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2]


def contrast_ratio(fg: str, bg: str) -> float:
    c1, c2 = parse_rgb(fg), parse_rgb(bg)
    if not c1 or not c2:
        return 0.0
    l1, l2 = luminance(c1), luminance(c2)
    return round((max(l1, l2) + 0.05) / (min(l1, l2) + 0.05), 2)


def boxes_intersect(a: dict | None, b: dict | None) -> bool:
    if not a or not b:
        return False
    return (
        a["x"] < b["x"] + b["width"]
        and a["x"] + a["width"] > b["x"]
        and a["y"] < b["y"] + b["height"]
        and a["y"] + a["height"] > b["y"]
    )


def verify_run(browser, studio_url: str, theme_label: str, theme_slug: str, dataset: str, vw: int, vh: int, tmp_dir: str) -> dict:
    context = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    page = context.new_page()
    page.goto(studio_url, wait_until="domcontentloaded")
    page.wait_for_selector("header", timeout=8000)

    # Ensure clean state for dataset
    page.evaluate("() => { localStorage.removeItem('foliosheet_data_v1'); localStorage.removeItem('foliosheet_quickstart_v1'); }")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("header", timeout=8000)

    if dataset == "empty":
        page.get_by_role("button", name="Start with a blank sheet", exact=True).click()
        page.get_by_role("button", name="Replace sample", exact=True).click()

    # Set contactFormEndpoint on first tab so contact form mock test can run
    endpoint_input = page.locator("input[placeholder*='Web3Forms']")
    if endpoint_input.count() > 0:
        endpoint_input.fill("test-web3forms-key")

    page.get_by_role("tab", name=theme_label, exact=True).click()

    with page.expect_download() as dl_info:
        page.get_by_role("button", name="Export HTML", exact=True).click()
        warn_btn = page.get_by_role("button", name="Export sample anyway", exact=True)
        if warn_btn.count() > 0 and warn_btn.is_visible():
            warn_btn.click()

    dl = dl_info.value
    html_path = os.path.join(tmp_dir, f"export_{theme_slug}_{dataset}_{vw}.html")
    dl.save_as(html_path)
    with open(html_path, "r", encoding="utf-8") as f:
        raw_html = f.read()

    # Open exported file offline at target viewport
    exp_page = browser.new_page(viewport={"width": vw, "height": vh})
    console_errors = []
    external_requests = []

    exp_page.on("pageerror", lambda err: console_errors.append(str(err)))
    exp_page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)

    def handle_route(route):
        url = route.request.url
        if url.startswith("https://api.web3forms.com/submit"):
            # Intercepted in contact form test below; never hit real network
            route.continue_()
            return
        if not (url.startswith("file://") or url.startswith("data:")):
            external_requests.append(url)
            route.abort()
            return
        route.continue_()

    exp_page.route("**/*", handle_route)
    exp_page.goto(f"file:///{html_path.replace(os.sep, '/')}", wait_until="domcontentloaded")
    exp_page.wait_for_timeout(200)

    overflow = exp_page.evaluate("() => document.documentElement.scrollWidth > window.innerWidth")
    has_sample_banner = "Sample Demo Data" in raw_html

    # The editorial export has no 3D canvas, so legacy 3D nodes must be absent.
    hero_overlap = exp_page.locator("#heroCanvas, .hero-canvas-box, .stats-grid, .tilt-card").count() > 0

    empty_clean = True
    if dataset == "empty":
        headings = exp_page.evaluate("() => Array.from(document.querySelectorAll('h2')).map(h => h.textContent)")
        forbidden_headings = {
            "Selected work",
            "About",
            "Skills",
            "Experience",
            "In their words",
            "Clients & collaborators",
            "Press & recognition",
        }
        stats_count = exp_page.locator(".stats-bar .stat").count()
        quotes_count = exp_page.locator("blockquote").count()
        empty_clean = not any(h in forbidden_headings for h in headings) and stats_count == 0 and quotes_count == 0

    # Contrast checks from computed styles
    styles = exp_page.evaluate("""() => {
      const body = getComputedStyle(document.body);
      const mutedEl = document.querySelector('.hero-lede') || document.querySelector('.contact-lede') || document.querySelector('.label');
      const linkEl = document.querySelector('.nav-links a') || document.querySelector('.footer-links a');
      const btnEl = document.querySelector('.btn-primary');
      const metaEl = document.querySelector('.role') || document.querySelector('.contact-lede') || document.querySelector('.footer-row');
      return {
        bodyFg: body.color,
        bodyBg: body.backgroundColor,
        mutedFg: mutedEl ? getComputedStyle(mutedEl).color : body.color,
        linkFg: linkEl ? getComputedStyle(linkEl).color : body.color,
        btnFg: btnEl ? getComputedStyle(btnEl).color : null,
        btnBg: btnEl ? getComputedStyle(btnEl).backgroundColor : null,
        metaFg: metaEl ? getComputedStyle(metaEl).color : null,
        metaBg: body.backgroundColor,
      };
    }""")

    body_cr = contrast_ratio(styles["bodyFg"], styles["bodyBg"])
    muted_cr = contrast_ratio(styles["mutedFg"], styles["bodyBg"])
    link_cr = contrast_ratio(styles["linkFg"], styles["bodyBg"])
    btn_cr = contrast_ratio(styles["btnFg"], styles["btnBg"]) if styles["btnFg"] and styles["btnBg"] else 21.0
    meta_cr = contrast_ratio(styles["metaFg"], styles["metaBg"]) if styles["metaFg"] and styles["metaBg"] else 21.0
    contrast_ok = min(body_cr, muted_cr, link_cr, btn_cr, meta_cr) >= 4.5

    # Snapshot console errors before intentional 500 mock test
    initial_errors = list(console_errors)

    # Mocked Contact Form test (success then error)
    captured_payloads = []
    mock_mode = {"ok": True}

    def mock_form_route(route):
        if route.request.url.startswith("https://api.web3forms.com/submit"):
            captured_payloads.append(json.loads(route.request.post_data or "{}"))
            if mock_mode["ok"]:
                route.fulfill(status=200, content_type="application/json", body='{"success":true}')
            else:
                route.fulfill(status=500, content_type="application/json", body='{"success":false}')
        else:
            route.continue_()

    exp_page.unroute("**/*")
    exp_page.route("https://api.web3forms.com/submit", mock_form_route)

    exp_page.fill("#cfName", "Test User")
    exp_page.fill("#cfEmail", "test@example.com")
    exp_page.fill("#cfMsg", "Hello from verify_export")
    exp_page.click("#contactForm button[type='submit']")
    exp_page.wait_for_timeout(150)
    success_text = exp_page.locator("#cfStatus").text_content() or ""

    mock_mode["ok"] = False
    exp_page.fill("#cfName", "Test User")
    exp_page.fill("#cfEmail", "test@example.com")
    exp_page.fill("#cfMsg", "Trigger error")
    exp_page.click("#contactForm button[type='submit']")
    exp_page.wait_for_timeout(150)
    error_text = exp_page.locator("#cfStatus").text_content() or ""

    contact_ok = (
        len(captured_payloads) == 2
        and captured_payloads[0].get("name") == "Test User"
        and "sent" in success_text.lower()
        and "could not send" in error_text.lower()
    )

    exp_page.close()
    context.close()

    passed = (
        not overflow
        and len(initial_errors) == 0
        and len(external_requests) == 0
        and not hero_overlap
        and not has_sample_banner
        and empty_clean
        and contrast_ok
        and contact_ok
    )

    return {
        "run": f"{theme_slug}/{dataset}/{vw}x{vh}",
        "passed": passed,
        "size_bytes": len(raw_html.encode("utf-8")),
        "overflow": overflow,
        "errors": len(initial_errors),
        "external_reqs": len(external_requests),
        "hero_overlap": hero_overlap,
        "empty_clean": empty_clean,
        "min_contrast": min(body_cr, muted_cr, link_cr, btn_cr, meta_cr),
        "contact_ok": contact_ok,
    }


def main():
    parser = argparse.ArgumentParser(description="Verify exported standalone portfolio HTML across 12 runs.")
    parser.add_argument("--url", default="http://localhost:4173", help="Studio URL (default: http://localhost:4173)")
    args = parser.parse_args()

    themes = [("Obsidian", "obsidian"), ("Swiss Paper", "swiss"), ("Terminal", "terminal")]
    datasets = ["sample", "empty"]
    viewports = [(1440, 900), (375, 812)]

    results = []
    with tempfile.TemporaryDirectory() as tmp_dir:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for theme_label, theme_slug in themes:
                for dataset in datasets:
                    for vw, vh in viewports:
                        results.append(verify_run(browser, args.url, theme_label, theme_slug, dataset, vw, vh, tmp_dir))
            browser.close()

    print("| Run | Status | Size (B) | Overflow | Errors | Ext Reqs | Overlap | Empty OK | Min Contrast | Contact Mock |")
    print("| :--- | :--- | ---: | :--- | ---: | ---: | :--- | :--- | ---: | :--- |")
    for r in results:
        status = "PASS" if r["passed"] else "FAIL"
        print(
            f"| {r['run']} | {status} | {r['size_bytes']} | {r['overflow']} | {r['errors']} | "
            f"{r['external_reqs']} | {r['hero_overlap']} | {r['empty_clean']} | {r['min_contrast']} | {r['contact_ok']} |"
        )

    passed_count = sum(1 for r in results if r["passed"])
    print(f"\nPassed {passed_count}/{len(results)} runs.")
    sys.exit(0 if passed_count == len(results) else 1)


if __name__ == "__main__":
    main()
