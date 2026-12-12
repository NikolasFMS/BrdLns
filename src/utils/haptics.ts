class HapticsEngine {
  public enabled = true;

  private vibrate(pattern: number | number[]) {
    if (!this.enabled) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore unsupported environments
      }
    }
  }

  tap() {
    this.vibrate(12);
  }

  commit() {
    this.vibrate(22);
  }

  snap() {
    this.vibrate([18, 30, 35]);
  }

  error() {
    this.vibrate([45, 35, 45]);
  }

  success() {
    this.vibrate([25, 40, 25, 40, 60]);
  }

  surrender() {
    this.vibrate([35, 45, 50]);
  }
}

export const hapticsEngine = new HapticsEngine();
