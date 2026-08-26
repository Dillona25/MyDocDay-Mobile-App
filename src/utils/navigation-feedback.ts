const toastPresentationDelayMs = 650;

// Leaves success feedback visible on the current screen before navigation starts.
export function waitForToastPresentation() {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, toastPresentationDelayMs);
  });
}
