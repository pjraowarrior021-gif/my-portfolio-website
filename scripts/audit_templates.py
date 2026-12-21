import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
catalog_path = ROOT / "src" / "templates" / "catalog.ts"
wasm_path = ROOT / "public" / "folio_wasm.wasm"

text = catalog_path.read_text(encoding="utf-8")
slugs = re.findall(r"slug:\s*'([^']+)'", text)
names = re.findall(r"name:\s*'([^']+)'", text)
variants = re.findall(r"sceneVariant:\s*'([^']+)'", text)

assert len(slugs) >= 32, f"Expected >= 32 templates, found {len(slugs)}"
assert len(slugs) == len(set(slugs)), "Duplicate template slugs found"
assert len(names) == len(set(names)), "Duplicate template names found"
assert len(variants) == len(set(variants)), "Duplicate sceneVariant values found"
assert wasm_path.exists() and wasm_path.stat().st_size > 0, "Missing public/folio_wasm.wasm"

print(
    f"OK: {len(slugs)} unique templates, {len(variants)} unique sceneVariants, "
    f"folio_wasm.wasm={wasm_path.stat().st_size} bytes"
)
sys.exit(0)
