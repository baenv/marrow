// Who sees marrow's window: 0 whoever works in it, 1 whoever works in another app beside it, 2 nobody, as it is
// covered, minimised or on another desktop. AppKit answers on the main thread only, so this says what it answered last.
#include <stdint.h>
#ifdef __APPLE__
#include <dispatch/dispatch.h>
#include <objc/message.h>
#include <objc/runtime.h>
#include <stdatomic.h>
static _Atomic uint32_t sight;
#define ASK(T, who, what) ((T (*)(id, SEL))objc_msgSend)((id)(who), sel_registerName(what))
// The window keeps three pictures of itself for 120 frames a second. marrow draws 40 at most, and two do for that.
static int two_pictures(id app) {
    id window = ASK(id, ASK(id, app, "windows"), "firstObject");
    id drawn = ASK(id, ASK(id, ASK(id, window, "contentView"), "subviews"), "lastObject");
    id layer = ASK(id, drawn, "layer");
    SEL set = sel_registerName("setMaximumDrawableCount:");
    if (!layer || !class_respondsToSelector(object_getClass(layer), set)) return 0;
    ((void (*)(id, SEL, unsigned long))objc_msgSend)(layer, set, 2);
    return 1;
}
static void look(void *none) {
    (void)none;
    id app = ASK(id, objc_getClass("NSApplication"), "sharedApplication");
    static int two;
    if (!two) two = two_pictures(app);
    int seen = (ASK(unsigned long, app, "occlusionState") & 2) != 0; // NSApplicationOcclusionStateVisible
    atomic_store(&sight, !seen ? 2 : ASK(BOOL, app, "isActive") ? 0 : 1);
}
uint32_t marrow_sight(void) {
    dispatch_async_f(dispatch_get_main_queue(), 0, look);
    return atomic_load(&sight);
}
#else
uint32_t marrow_sight(void) { return 0; }
#endif
