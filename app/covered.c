// Whether no part of marrow's window can be seen: covered, minimised, or on another desktop.
// AppKit answers on the main thread only, so this says what it answered last, and asks again.
#include <stdint.h>
#ifdef __APPLE__
#include <dispatch/dispatch.h>
#include <objc/message.h>
#include <objc/runtime.h>
#include <stdatomic.h>
static _Atomic uint32_t covered;
static void look(void *none) {
    (void)none;
    id app = ((id (*)(id, SEL))objc_msgSend)((id)objc_getClass("NSApplication"), sel_registerName("sharedApplication"));
    unsigned long state = ((unsigned long (*)(id, SEL))objc_msgSend)(app, sel_registerName("occlusionState"));
    atomic_store(&covered, (state & 2) == 0); // NSApplicationOcclusionStateVisible
}
uint32_t marrow_covered(void) {
    dispatch_async_f(dispatch_get_main_queue(), 0, look);
    return atomic_load(&covered);
}
#else
uint32_t marrow_covered(void) { return 0; }
#endif
