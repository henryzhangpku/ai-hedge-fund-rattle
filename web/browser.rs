// WebAssembly boundary for the compatibility build. Only numeric controls
// cross the boundary. The input tape is bundled at build time.
mod input;
mod portfolio;
mod policy;
mod engine;
use std::cell::RefCell;
use std::ffi::CString;
thread_local! {
    static OUTPUT: RefCell<CString> = RefCell::new(CString::default());
}

#[unsafe(no_mangle)]
pub extern "C" fn run(strategy: u32, cap: u32, fees: u32, capital: u32, analyst: u32) -> *const u8 {
    let mut f = input::parse(include_str!("../examples/fund.txt"));
    if (1..=4).contains(&strategy) {
        f.slices=[0.;4];
        f.slices[strategy as usize-1]=1.;
    }
    f.capital=capital.clamp(1000,1000000) as f64;
    f.limits.position=cap.clamp(1,100) as f64/100.;
    if fees==0 {
        f.spread=0.;
        f.commission=0.;
        f.impact=0.;
    }
    if (1..=5).contains(&analyst) {
        for day in &mut f.days {
            for bar in &mut day.bars { bar.votes[analyst as usize-1]=None; }
        }
    }
    let mut book=engine::Book::new(&f);
    let mut log=String::new();
    for i in 0..f.days.len() {
        log.push_str(&book.session(&f,i));
    }
    log.push_str(&book.browser_summary());
    OUTPUT.with(|output|{
        output.replace(CString::new(log).unwrap());
        output.borrow().as_ptr().cast()
    })
}
