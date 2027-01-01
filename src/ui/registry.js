// The lists of scenes and modal screens. Modules add their screens here.
// This module imports nothing, so that there are no import cycles.

export const scenes = {};
export const modals = {};

export function registerScene(name, mount) {
  scenes[name] = mount;
}

// A modal opens over the current scene. It returns a Promise. The lines that the world still wants to say go at its
// start, and its own voice ends at its end (#217); the lines that came while it was open are said then (#237).
export function registerModal(name, open) {
  modals[name] = async (ctx, ...rest) => {
    ctx.activeVillage?.hushVoice?.();
    try {
      return await open(ctx, ...rest);
    } finally {
      ctx.activeVillage?.hushVoice?.({ page: true });
    }
  };
}
