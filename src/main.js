const logger = {
  verbose: true, // enable for debug logs

  init() {
    this.console = document.getElementById('console');
  },
  info(msg) {
    this.log('[+]', `${msg}`);
  },
  error(msg) {
    this.log('[-]', `${msg}`);
  },
  debug(msg) {
    if (this.verbose) this.log('[*]', `${msg}`);
  },
  log(prefix, msg) {
    if (!this.console) return;

    this.console.append(`${prefix} ${String(msg).replace(/\n/g, `\n${prefix} `)}\n`);
    this.console.scrollTop = this.console.scrollHeight;
  },
};

window.onerror = function (message, source, line, column, error) {
  let msg = message;

  if (error && error.stack) {
    msg += `\n${error.stack}`;
  } else {
    msg += `\n@${source}:${line}:${column}`;
  }

  logger.error(msg);
  return true;
};

window.onunhandledrejection = function (event) {
  const err = event.reason;

  let msg = err && err.message ? err.message : String(err);

  if (err && err.stack) {
    msg += `\n${err.stack}`;
  }

  logger.error(msg);
};

function load_script(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = src.startsWith('src/') ? `./${src}` : src;
    script.onload = resolve;
    script.onerror = () => {
      reject(new Error(`Failed to load script: ${src}`));
    };
    document.head.appendChild(script);
  });
}

async function load_file(src) {
  // The existing PS4 exploit loader requests payload.bin. Keep its implementation
  // untouched and route that request to the HEN chosen in the page UI.
  if (src === 'src/ps4/payload.bin' && window.selectedPayloadPath) {
    src = window.selectedPayloadPath;
  } else if (src.startsWith('src/')) {
    src = `./${src}`;
  }

  const res = await fetch(src);

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${src}`);
  }

  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

async function main() {
  await load_script('src/misc.js');

  version.init();

  switch (version.console) {
    case 4:
      await load_script('src/ps4/impl.js');
      break;
    case 5:
      await load_script('src/ps5/impl.js');
      break;
    default:
      throw new Error(`Unsupported console ${version.console}`);
  }

  await load_script('src/userland.js');
  await userland_main();

  await load_script('src/kernel.js');
  await kernel_main();
}

logger.init();

const payloadSelect = document.getElementById('hen-flavor');
const startButton = document.getElementById('start');
const platformLabel = document.getElementById('platform');
const savedPayload = localStorage.getItem('wobkot-hen-flavor');

if (savedPayload && [...payloadSelect.options].some((option) => option.value === savedPayload)) {
  payloadSelect.value = savedPayload;
}
window.selectedPayloadPath = payloadSelect.value;
localStorage.setItem('wobkot-hen-flavor', payloadSelect.value);

payloadSelect.addEventListener('change', () => {
  window.selectedPayloadPath = payloadSelect.value;
  localStorage.setItem('wobkot-hen-flavor', payloadSelect.value);
});

const ua = navigator.userAgent;
if (/PlayStation 4/i.test(ua)) {
  platformLabel.textContent = 'PlayStation 4 detected — firmware support depends on the exploit build.';
} else if (/PlayStation 5/i.test(ua)) {
  platformLabel.textContent = 'PlayStation detected — this HEN selector is for PS4.';
} else {
  platformLabel.textContent = 'Platform not detected — open this page in the console browser.';
  platformLabel.style.color = '#efc46c';
}

let started = false;
startButton.addEventListener('click', async () => {
  if (started) return;
  started = true;
  startButton.disabled = true;
  startButton.querySelector('.start-label').textContent = 'Starting…';
  try {
    await main();
  } catch (error) {
    logger.error(error && error.stack ? error.stack : error);
    startButton.disabled = false;
    startButton.querySelector('.start-label').textContent = 'Click to retry';
    started = false;
  }
});
