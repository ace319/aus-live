// Prefer WebGL, but preserve the same scene and camera controls without a GPU.
window.startAUS = async function (build) {
  const url = new URL(location.href);
  // Recovery applies to one load only. A refresh tries the visitor's original mode.
  const recovery = url.searchParams.get('recover3d');
  if (recovery) {
    url.searchParams.delete('recover3d');
    history.replaceState(history.state, '', url.href);
  }
  const quality = recovery === 'lite' || recovery === 'cpu' ? recovery : url.searchParams.get('quality');
  // The detailed scene is the default on desktops, including Chrome on macOS.
  let software = quality === 'cpu' || quality === '2d';
  let lite = software || quality === 'lite' || (!quality && matchMedia('(pointer: coarse)').matches);
  // A phone's own graphics chip smooths edges cheaply. Leave it out when recovering from a failure.
  let smoothEdges = !lite || (!recovery && matchMedia('(pointer: coarse)').matches);
  let stopped = false, renderer;
  let creationError = '';
  let stage = 'library';
  const retry = () => {
    if (stopped) return;
    stopped = true;
    url.searchParams.set('recover3d', !lite ? 'lite' : 'cpu');
    location.replace(url.href);
  };
  try {
    const [THREE, { OrbitControls }] = await Promise.all([
      import('./vendor/three-r160/three.module.min.js'),
      import('./vendor/three-r160/OrbitControls.js'),
    ]);
    let canvas = document.getElementById('stage');
    stage = 'renderer';
    while (!software && !renderer) {
      canvas.addEventListener('webglcontextcreationerror', e => {
        creationError = e.statusMessage || 'The browser could not create a WebGL context.';
      }, { once: true });
      try {
        renderer = new THREE.WebGLRenderer({
          canvas, antialias: smoothEdges, logarithmicDepthBuffer: !window.AUS?.LOOK?.lean,   // a lean look fits its depth range to the view instead
          powerPreference: lite ? 'low-power' : 'default',
        });
        canvas.addEventListener('webglcontextlost', retry, {once:true});
      } catch (error) {
        if (!creationError) creationError = error.message || 'WebGL initialization failed.';
        console.warn('WebGL initialization failed', error);
        // A failed WebGL initialization can still bind the canvas to that context.
        const fresh = canvas.cloneNode(false);
        canvas.replaceWith(fresh);
        canvas = fresh;
        // Try WebGL without multisampling before switching to software.
        if (smoothEdges) {
          lite = true;
          smoothEdges = false;
        } else software = true;
      }
    }
    if (software) {
      const {softwareRenderer} = await import('./software.js');
      renderer = softwareRenderer(THREE, canvas);
    }
    const pixelRatio = () => {
      const size = Math.max(innerWidth, innerHeight);
      if (software) return Math.min(1.5, 1920 / size);
      // Phones pack in more pixels than they need to draw. Twice the page's own grid looks sharp on all of them.
      return lite ? Math.min(recovery ? 1 : 2, 1800 / size, devicePixelRatio || 1) : Math.min(2, 2880 / size, devicePixelRatio || 1);
    };
    const graphics = {
      name: software ? 'Software 3D' : renderer.capabilities.isWebGL2 ? 'WebGL 2' : 'WebGL 1',
      reason: !software ? '' : recovery === 'cpu' ? 'lost' : quality === 'cpu' || quality === '2d' ? 'requested' : 'unavailable',
      creationError: software ? creationError : ''
    };
    stage = 'scene';
    await build({ THREE, OrbitControls, canvas, renderer, lite, software, graphics, pixelRatio, stopped: () => stopped });
    if (!software && renderer.getContext().isContextLost()) retry();
  } catch (error) {
    console.error('3D startup failed',error);
    if (!software && renderer?.getContext().isContextLost()) return retry();
    stopped = true;
    const fail = document.getElementById('fail');
    const message = {
      library: 'The 3D library could not load from this site.',
      renderer: 'The browser could not start the 3D renderer.',
      scene: 'The renderer started but the model could not finish loading.'
    }[stage];
    fail.innerHTML = '<p></p><button type="button">Reload 3D</button>';
    fail.querySelector('p').textContent = message;
    document.title = 'AUS Live · ' + stage + ' error';
    fail.querySelector('button').onclick = () => location.reload();
    fail.hidden = false;
  }
};
