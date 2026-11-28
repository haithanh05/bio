// Âm thanh 8-bit được tạo bằng Web Audio API, không cần tệp âm thanh bên ngoài.
const soundToggle = document.getElementById("sound-toggle");
let soundEnabled = false;
let audioContext;

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundToggle.setAttribute(
    "aria-label",
    soundEnabled ? "Tắt âm thanh 8-bit" : "Bật âm thanh 8-bit"
  );
});

function playClickSound() {
  if (!soundEnabled) return;

  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast("Trình duyệt không hỗ trợ âm thanh.", true);
    soundEnabled = false;
    soundToggle.setAttribute("aria-pressed", "false");
    soundToggle.setAttribute("aria-label", "Bật âm thanh 8-bit");
    return;
  }

  audioContext = audioContext || new AudioContextClass();
  if (audioContext.state === "suspended") {
    audioContext.resume();
  }

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(740, audioContext.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(520, audioContext.currentTime + 0.075);
  gain.gain.setValueAtTime(0.055, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.09);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.09);
}

document.querySelectorAll(".link-card").forEach((card) => {
  card.addEventListener("click", (event) => {
    if (event.target.closest(".copy-button")) return;
    playClickSound();
  });
});

// Sao chép nội dung và thông báo kết quả rõ ràng nếu quyền clipboard bị từ chối.
const toast = document.getElementById("toast");
let toastTimer;

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2400);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const temporaryInput = document.createElement("textarea");
      temporaryInput.value = text;
      temporaryInput.setAttribute("readonly", "");
      temporaryInput.style.position = "fixed";
      temporaryInput.style.opacity = "0";
      document.body.appendChild(temporaryInput);
      temporaryInput.select();
      const copied = document.execCommand("copy");
      temporaryInput.remove();
      if (!copied) throw new Error("Clipboard copy command was rejected.");
    }
    showToast("Đã sao chép!");
  } catch (error) {
    console.error("Không thể sao chép vào clipboard:", error);
    showToast("Không thể sao chép. Vui lòng thử lại.", true);
  }
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    copyText(button.dataset.copy);
  });
});

// Tạo QR theo địa chỉ hiện tại để dùng được cả trên tên miền GitHub Pages.
const qrDialog = document.getElementById("qr-dialog");
const qrContainer = document.getElementById("qr-code");
const qrUrl = document.getElementById("qr-url");
let qrGenerated = false;

document.getElementById("qr-open").addEventListener("click", () => {
  const currentUrl = window.location.href;
  qrUrl.textContent = currentUrl;

  if (!qrGenerated) {
    if (typeof window.QRCode === "function") {
      new window.QRCode(qrContainer, {
        text: currentUrl,
        width: 200,
        height: 200,
        colorDark: "#171923",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      const fallback = document.createElement("p");
      fallback.className = "qr-unavailable";
      fallback.textContent = "Không tải được thư viện QR. Hãy sao chép địa chỉ trang ở bên dưới.";
      qrContainer.appendChild(fallback);
    }
    qrGenerated = true;
  }

  if (typeof qrDialog.showModal === "function") {
    qrDialog.showModal();
  } else {
    qrDialog.setAttribute("open", "");
  }
});

qrDialog.addEventListener("click", (event) => {
  if (event.target === qrDialog) qrDialog.close();
});
