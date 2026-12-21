export const NOTICE_KEY = 'utopiaSheet.reworkNoticeDismissed';

export function showReworkNotice(dialog, storage) {
    try {
        storage ??= window.localStorage;
        if (storage.getItem(NOTICE_KEY) === 'true') return false;
    } catch {
        // Still show the notice if storage is unavailable.
    }
    dialog.addEventListener('close', () => {
        try {
            storage?.setItem(NOTICE_KEY, 'true');
        } catch {
            // Dismissal remains effective for this page visit.
        }
    }, { once: true });
    dialog.showModal();
    return true;
}
