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
  const cropSize = 150;
  const iconSources = [
    { x: 136, y: 212 },
    { x: 324, y: 212 },
    { x: 510, y: 212 },
    { x: 695, y: 212 },
    { x: 882, y: 212 },
  ];
  const iconTargets = [850, 1050, 1250, 1450, 1650];
  let logoImage;
  let bannerImage;
  let currentTime = 0;
  let previousTimestamp = null;
  let playing = false;
  let recording = false;
  let recorder;

  const clamp01 = value => Math.max(0, Math.min(1, value));
  const progress = (time, start, end) => clamp01((time - start) / (end - start));
  const easeOutCubic = value => 1 - Math.pow(1 - value, 3);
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

  function drawLogo(time) {
    const entrance = easeOutBack(progress(time, 0.25, 1.35));
    const movement = easeInOutCubic(progress(time, 2.15, 3.15));
    const exit = easeInOutCubic(progress(time, 7.25, 8));
    const x = 960 + (400 - 960) * movement;
    const y = 500 + (540 - 500) * movement;
    const baseSize = 430 + (360 - 430) * movement;
    const size = baseSize * (0.45 + 0.55 * entrance) * (1 - 0.08 * exit);
    const rotation = -0.18 * (1 - entrance) + 0.03 * Math.sin(time * 2) * movement * (1 - exit);
    const alpha = clamp01(progress(time, 0.25, 0.8)) * (1 - exit);
    drawCenteredImage(logoImage, x, y, size, rotation, alpha);
  }

  function drawDivider(time) {
    const entrance = easeOutCubic(progress(time, 2.6, 3.5));
    const exit = easeInOutCubic(progress(time, 7.25, 8));
    const halfHeight = 280 * entrance;
    context.save();
    context.globalAlpha = entrance * (1 - exit);
    context.strokeStyle = '#111111';
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(700, 540 - halfHeight);
    context.lineTo(700, 540 + halfHeight);
    context.stroke();
    context.restore();
  }

  function drawIcons(time) {
    const exit = easeInOutCubic(progress(time, 7.25, 8));
    iconSources.forEach((source, index) => {
      const entrance = progress(time, 3 + index * 0.18, 3.85 + index * 0.18);
      const eased = easeOutBack(entrance);
      const pulse = time > 5.2 ? 1 + 0.035 * Math.sin((time - 5.2) * 4 + index * 0.7) : 1;
      const size = 130 * (0.2 + 0.8 * eased) * pulse * (1 - 0.08 * exit);
      const rotation = -Math.PI / 2 * (1 - eased) + 0.04 * Math.sin(time * 2 + index) * entrance;
      const alpha = clamp01(entrance * 1.5) * (1 - exit);
      drawCenteredImage(bannerImage, iconTargets[index], 400, size, rotation, alpha, source);
    });
  }

  function drawTrackedText(text, centerX, y, fontSize, tracking, alpha, reveal) {
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = '#161616';
    context.font = `300 ${fontSize}px Arial, Helvetica, sans-serif`;
    context.textBaseline = 'middle';
    const characters = [...text];
    const widths = characters.map(character => context.measureText(character).width);
    const totalWidth = widths.reduce((sum, characterWidth) => sum + characterWidth, 0)
      + tracking * (characters.length - 1);
    if (reveal < 1) {
      context.beginPath();
      context.rect(
        centerX - totalWidth / 2 - 20,
        y - fontSize,
        (totalWidth + 40) * reveal,
        fontSize * 2,
      );
      context.clip();
    }
    let x = centerX - totalWidth / 2;
    characters.forEach((character, index) => {
      context.fillText(character, x, y);
      x += widths[index] + tracking;
    });
    context.restore();
  }

  function drawText(time) {
    const entrance = easeOutCubic(progress(time, 4.35, 5.35));
    const exit = easeInOutCubic(progress(time, 7.25, 8));
    const alpha = entrance * (1 - exit);
    const tracking = 14 - 9 * entrance;
    drawTrackedText('ACTU GAMING / ROCKET LEAGUE', 1250, 580, 34, tracking, alpha, entrance);
    const lineWidth = 620 * entrance;
    context.save();
    context.globalAlpha = alpha;
    context.fillStyle = '#111111';
    context.fillRect(1250 - lineWidth / 2, 640, lineWidth, 4);
    context.restore();
  }

  function render(time) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
    if (!logoImage || !bannerImage) {
      return;
    }
    drawLogo(time);
    drawDivider(time);
    drawIcons(time);
    drawText(time);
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
      downloadLink.download = 'kisuke-actu-gaming-rocket-league.webm';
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
