#![no_std]

use core::panic::PanicInfo;

#[panic_handler]
fn panic(_info: &PanicInfo) -> ! {
    loop {}
}

// Fixed 4096-float scratch buffer in linear WASM memory (16 KB) for zero-alloc JS interop.
const MAX_FLOATS: usize = 4096;
static mut BUFFER: [f32; MAX_FLOATS] = [0.0; MAX_FLOATS];

#[no_mangle]
pub extern "C" fn get_buffer_ptr() -> *mut f32 {
    unsafe { BUFFER.as_mut_ptr() }
}

#[no_mangle]
pub extern "C" fn get_buffer_len() -> usize {
    MAX_FLOATS
}

/// Fast Taylor-series sine approximation for no_std WASM without libm bloat.
#[inline(always)]
fn fast_sin(mut x: f32) -> f32 {
    const PI: f32 = 3.14159265;
    const TWO_PI: f32 = 6.28318531;
    x -= ((x + PI) / TWO_PI) as i32 as f32 * TWO_PI;
    if x < -PI {
        x += TWO_PI;
    } else if x > PI {
        x -= TWO_PI;
    }
    let b = 4.0 / PI;
    let c = -4.0 / (PI * PI);
    let y = b * x + c * x * if x < 0.0 { -x } else { x };
    0.225 * (y * if y < 0.0 { -y } else { y } - y) + y
}

#[inline(always)]
fn fast_cos(x: f32) -> f32 {
    fast_sin(x + 1.57079632)
}

/// Computes 3D wave/terrain height displacements in BUFFER[0..count].
/// Each entry i writes Y displacement from grid coordinates (i % cols, i / cols).
#[no_mangle]
pub extern "C" fn compute_wave_field(
    cols: usize,
    rows: usize,
    time: f32,
    amp: f32,
    freq: f32,
) -> usize {
    let count = cols * rows;
    let limit = if count > MAX_FLOATS { MAX_FLOATS } else { count };
    let half_c = (cols as f32) * 0.5;
    let half_r = (rows as f32) * 0.5;

    for i in 0..limit {
        let gx = (i % cols) as f32 - half_c;
        let gz = (i / cols) as f32 - half_r;
        let w1 = fast_sin(gx * freq + time * 1.4);
        let w2 = fast_cos(gz * (freq * 0.85) - time * 1.1);
        let ripple = fast_sin((gx * gx + gz * gz) * 0.08 - time * 1.8) * 0.35;
        unsafe {
            BUFFER[i] = (w1 * w2 + ripple) * amp;
        }
    }
    limit
}

/// Computes 3D orbital node positions (x, y, z triplets) in BUFFER[0..count*3].
#[no_mangle]
pub extern "C" fn step_orbital_nodes(
    count: usize,
    time: f32,
    radius: f32,
    burst: f32,
) -> usize {
    let max_nodes = MAX_FLOATS / 3;
    let n = if count > max_nodes { max_nodes } else { count };

    for i in 0..n {
        let fi = i as f32;
        let angle = fi * 2.3999632 + time * (0.35 + (i % 5) as f32 * 0.06);
        let elev = fast_sin(fi * 0.7 + time * 0.5) * 0.65;
        let r = radius * (1.0 + burst * 0.45 * fast_sin(fi + time * 2.0));
        let idx = i * 3;
        unsafe {
            BUFFER[idx] = fast_cos(angle) * r;
            BUFFER[idx + 1] = elev * r * 0.65;
            BUFFER[idx + 2] = fast_sin(angle) * r;
        }
    }
    n * 3
}
