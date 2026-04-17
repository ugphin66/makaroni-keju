const state = {
  cacheAtDepthEnabled: true,
};

export function getSettings() {
  return { ...state };
}

export function patchSettings(update: Partial<typeof state>) {
  if (typeof update.cacheAtDepthEnabled === "boolean") {
    state.cacheAtDepthEnabled = update.cacheAtDepthEnabled;
  }
}
