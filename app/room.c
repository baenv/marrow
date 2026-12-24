// Gives the memory of a buffer back to the system while the buffer stays. Its bytes may be anything after this.
// macOS keeps a long buffer that was freed for the next one, and counts it as marrow's until then.
#include <stddef.h>
#include <stdint.h>
#include <sys/mman.h>
#include <unistd.h>
void marrow_give_back(const uint8_t *room, size_t len) {
#ifdef __APPLE__
    uintptr_t page = (uintptr_t)getpagesize(), from = ((uintptr_t)room + page - 1) & ~(page - 1), to = ((uintptr_t)room + len) & ~(page - 1);
    if (to > from) madvise((void *)from, to - from, MADV_FREE_REUSABLE);
#else
    (void)room, (void)len;
#endif
}
