(() => {
  const canvas = document.getElementById('animation');
  const context = canvas.getContext('2d');
  const playButton = document.getElementById('play');
  const replayButton = document.getElementById('replay');
  const recordButton = document.getElementById('record');
  const downloadLink = document.getElementById('download');
  const status = document.getElementById('status');
  const duration = 8;
  const width = canvas.width;
  const height = canvas.height;
  const centerX = 960;
  const centerY = 540;
  const cropSize = 150;
  const iconSources = [
    { x: 136, y: 212 },
    { x: 324, y: 212 },
    { x: 510, y: 212 },
    { x: 695, y: 212 },
    { x: 882, y: 212 },
  ];
  const iconTargets = [460, 710, 960, 1210, 1460];
  let logoImage;
  let bannerImage;
  let currentTime = 0;
  let previousTimestamp = null;
  let playing = false;
  let recording = false;
  let recorder;

  const clamp01 = value => Math.max(0, Math.min(1, value));
  const progress = (time, start, end) => clamp01((time - start) / (end - start));
  const easeInOutCubic = value => value < 0.5
    ? 4 * value * value * value
    : 1 - Math.pow(-2 * value + 2, 3) / 2;
  const easeOutBack = value => {
    const overshoot = 1.70158;
    return 1 + (overshoot + 1) * Math.pow(value - 1, 3) + overshoot * Math.pow(value - 1, 2);
  };

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.addEventListener('load', () => resolve(image), { once: true });
      image.addEventListener('error', reject, { once: true });
      image.src = source;
    });
  }

  function drawCenteredImage(image, x, y, size, rotation, alpha, source) {
    context.save();
    context.globalAlpha = alpha;
    context.translate(x, y);
    context.rotate(rotation);
    if (source) {
      context.drawImage(
        image,
        source.x - cropSize / 2,
        source.y - cropSize / 2,
        cropSize,
        cropSize,
        -size / 2,
        -size / 2,
        size,
        size,
      );
    } else {
      context.drawImage(image, -size / 2, -size / 2, size, size);
    }
    context.restore();
  }

  function drawIcons(time) {
    iconSources.forEach((source, index) => {
      const entrance = progress(time, 0.2 + index * 0.1, 1 + index * 0.1);
      const eased = easeOutBack(entrance);
      const entranceAlpha = clamp01(entrance * 1.5);
      if (index === 2) {
        const centerEnergy = progress(time, 1.2, 1.6) * (1 - progress(time, 2.6, 3.2));
        const prepare = easeInOutCubic(progress(time, 2.8, 4));
        const pulse = 1 + 0.05 * Math.sin((time - 1.2) * 4) * centerEnergy;
        const size = 150 * (0.2 + 0.8 * eased) * pulse + 30 * prepare;
        const rotation = -Math.PI / 2 * (1 - eased) + Math.PI / 2 * prepare;
        drawCenteredImage(bannerImage, centerX, centerY, size, rotation, entranceAlpha, source);
        return;
      }
      const direction = index < 2 ? -1 : 1;
      const dance = progress(time, 1.2, 1.6) * (1 - progress(time, 2.4, 2.8));
      const exit = easeInOutCubic(progress(time, 2.5 + (index % 2) * 0.1, 3.4 + (index % 2) * 0.1));
      const pulse = 1 + 0.12 * Math.sin((time - 1.2) * 5 + index) * dance;
      const size = 150 * (0.2 + 0.8 * eased) * pulse * (1 - 0.5 * exit);
      const x = iconTargets[index] + direction * (45 * dance + 260 * exit);
      const y = centerY + (index % 2 === 0 ? -1 : 1) * 70 * exit;
      const rotation = -Math.PI / 2 * (1 - eased)
        + direction * (Math.PI * 1.5 * progress(time, 1.2, 2.6) + Math.PI * exit);
      const alpha = entranceAlpha * (1 - exit);
      if (alpha > 0) {
        drawCenteredImage(bannerImage, x, y, size, rotation, alpha, source);
      }
    });
  }

  function drawCircularReveal(time) {
    const transition = easeInOutCubic(progress(time, 4, 6.2));
    const logoEntrance = easeOutBack(progress(time, 4, 6.2));
    const logoSize = 520 * (0.85 + 0.15 * logoEntrance);
    const logoRotation = -0.08 * (1 - transition);
    const logoAlpha = clamp01(progress(time, 4, 4.6));
    if (time < 6.2) {
      drawCenteredImage(logoImage, centerX, centerY, logoSize, logoRotation, logoAlpha);
      const innerRadius = 45 + 1600 * transition;
      const outerRadius = innerRadius + 25 * (1 - transition);
      context.save();
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.rect(0, 0, width, height);
      context.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
      context.fill('evenodd');
      context.restore();
      context.save();
      context.fillStyle = '#111111';
      context.beginPath();
      context.arc(centerX, centerY, outerRadius, 0, Math.PI * 2);
      context.arc(centerX, centerY, innerRadius, 0, Math.PI * 2, true);
      context.fill('evenodd');
      context.restore();
      return;
    }
    const settle = 1 - progress(time, 7.2, 7.8);
    const pulse = 1 + 0.015 * Math.sin((time - 6.2) * 2.5) * settle;
    const rotation = 0.02 * Math.sin((time - 6.2) * 2.5) * settle;
    drawCenteredImage(logoImage, centerX, centerY, 520 * pulse, rotation, 1);
  }

  function render(time) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    if (!logoImage || !bannerImage) {
      return;
    }
    if (time < 4) {
      drawIcons(time);
    } else {
      drawCircularReveal(time);
    }
  }

  function updatePlayButton() {
    playButton.textContent = playing ? 'Pause' : 'Lecture';
  }

  function stopRecording() {
    if (recorder && recorder.state === 'recording') {
      recorder.stop();
    }
  }

  function frame(timestamp) {
    if (previousTimestamp === null) {
      previousTimestamp = timestamp;
    }
    const delta = (timestamp - previousTimestamp) / 1000;
    previousTimestamp = timestamp;
    if (playing) {
      currentTime = Math.min(duration, currentTime + delta);
      if (currentTime >= duration) {
        playing = false;
        updatePlayButton();
        if (recording) {
          stopRecording();
        }
      }
    }
    render(currentTime);
    requestAnimationFrame(frame);
  }

  function startRecording() {
    if (recording) {
      return;
    }
    if (!canvas.captureStream || typeof MediaRecorder === 'undefined') {
      status.textContent = 'Cet navigateur ne permet pas l’enregistrement vidéo. Essayez Chrome ou Edge.';
      return;
    }
    const stream = canvas.captureStream(60);
    const mimeType = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ].find(type => MediaRecorder.isTypeSupported(type));
    const chunks = [];
    recorder = new MediaRecorder(stream, {
      ...(mimeType ? { mimeType } : {}),
      videoBitsPerSecond: 12000000,
    });
    recorder.addEventListener('dataavailable', event => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    });
    recorder.addEventListener('stop', () => {
      const blob = new Blob(chunks, { type: 'video/webm' });
      downloadLink.href = URL.createObjectURL(blob);
      downloadLink.download = 'kisuke-logo-final.webm';
      downloadLink.hidden = false;
      recording = false;
      recordButton.disabled = false;
      recordButton.textContent = 'Enregistrer la vidéo';
      playButton.disabled = false;
      replayButton.disabled = false;
      stream.getTracks().forEach(track => track.stop());
      status.textContent = 'Vidéo WebM prête à être téléchargée.';
    });
    recording = true;
    recordButton.disabled = true;
    recordButton.textContent = 'Enregistrement…';
    playButton.disabled = true;
    replayButton.disabled = true;
    downloadLink.hidden = true;
    currentTime = 0;
    playing = true;
    updatePlayButton();
    recorder.start();
    status.textContent = 'Enregistrement en cours… gardez cet onglet visible pendant 8 secondes.';
  }

  playButton.addEventListener('click', () => {
    if (currentTime >= duration) {
      currentTime = 0;
    }
    playing = !playing;
    updatePlayButton();
  });

  replayButton.addEventListener('click', () => {
    currentTime = 0;
    playing = true;
    updatePlayButton();
  });

  recordButton.addEventListener('click', startRecording);

  async function initialize() {
    try {
      [logoImage, bannerImage] = await Promise.all([
        loadImage(window.ANIMATION_ASSETS.logo),
        loadImage(window.ANIMATION_ASSETS.banner),
      ]);
      status.textContent = 'Animation prête.';
      playing = true;
      updatePlayButton();
      requestAnimationFrame(frame);
    } catch {
      status.textContent = 'Impossible de charger les images.';
    }
  }

  initialize();
})();
