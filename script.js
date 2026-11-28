const BGM_TRACKS = ['audio/nhac1.mp3', 'audio/nhac2.mp3']; // Thay đúng tên 2 file nhạc của bạn trong thư mục audio/

// Nhạc nền thử tự phát khi tải trang và tiếp tục ở lần chạm đầu tiên nếu trình duyệt chặn autoplay.
const backgroundMusic = document.getElementById("background-music");
backgroundMusic.volume = 0.35;
backgroundMusic.preload = "auto";
let currentTrackIndex = -1;

function chooseRandomTrack() {
  if (BGM_TRACKS.length === 0) return null;
  if (BGM_TRACKS.length === 1) return 0;

  let nextTrackIndex;
  do {
    nextTrackIndex = Math.floor(Math.random() * BGM_TRACKS.length);
  } while (nextTrackIndex === currentTrackIndex);
  return nextTrackIndex;
}

function reportMusicPlaybackError(error) {
  if (error && error.name === "NotAllowedError") return;
  console.error("Không thể phát nhạc nền:", error);
}

function startCurrentTrack() {
  if (!backgroundMusic.src) return;
  const playback = backgroundMusic.play();
  if (playback && typeof playback.catch === "function") {
    playback.catch(reportMusicPlaybackError);
  }
}

function playRandomTrack() {
  const nextTrackIndex = chooseRandomTrack();
  if (nextTrackIndex === null) return;

  currentTrackIndex = nextTrackIndex;
  backgroundMusic.src = BGM_TRACKS[currentTrackIndex];
  backgroundMusic.load();
  startCurrentTrack();
}

backgroundMusic.addEventListener("ended", playRandomTrack);
backgroundMusic.addEventListener("error", () => {
  console.error("Không tải được file nhạc:", BGM_TRACKS[currentTrackIndex]);
});

document.addEventListener("pointerdown", () => {
  if (backgroundMusic.paused) startCurrentTrack();
}, { once: true, passive: true });

document.addEventListener("keydown", () => {
  if (backgroundMusic.paused) startCurrentTrack();
}, { once: true });

playRandomTrack();

// Âm click 8-bit mặc định bật, tạo bằng Web Audio API thay vì dùng thêm tệp âm thanh.
let audioContext;

function playClickSound(kind = "link") {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;

  audioContext = audioContext || new AudioContextClass();
  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Không thể khởi động Web Audio API:", error);
    });
  }

  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const pitch = kind === "pet" ? 880 : kind === "coin" ? 1120 : 680;

  oscillator.type = "square";
  oscillator.frequency.setValueAtTime(pitch, now);
  oscillator.frequency.exponentialRampToValueAtTime(kind === "pet" ? 1175 : 480, now + 0.085);
  gain.gain.setValueAtTime(0.045, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.11);
}

document.querySelectorAll(".link-card").forEach((card) => {
  card.addEventListener("click", (event) => {
    if (event.target.closest(".copy-button")) return;
    playClickSound();
  });
});

// Đồng xu nảy lên và cộng điểm khi được nhấn.
const coinButton = document.getElementById("coin-button");
const coinCount = document.getElementById("coin-count");
let coins = 0;

coinButton.addEventListener("click", () => {
  coins = (coins + 1) % 100;
  coinCount.textContent = String(coins).padStart(2, "0");
  coinButton.setAttribute("aria-label", `Nhặt xu, hiện có ${coins} xu`);
  coinButton.classList.remove("is-bouncing");
  void coinButton.offsetWidth;
  coinButton.classList.add("is-bouncing");
  playClickSound("coin");
});

coinButton.addEventListener("animationend", () => {
  coinButton.classList.remove("is-bouncing");
});

// Toast dùng cho thao tác sao chép và lỗi clipboard.
const toast = document.getElementById("toast");
let toastTimer;
let bankToastTimer;

function showToast(message, isError = false) {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.toggle("is-error", isError);
  toast.classList.add("is-visible");
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2500);
}

function showBankToast(message, isError = false) {
  const bankToast = document.getElementById("bank-toast");
  bankToast.textContent = message;
  bankToast.classList.toggle("is-error", isError);
  bankToast.hidden = false;
  window.clearTimeout(bankToastTimer);
  bankToastTimer = window.setTimeout(() => {
    bankToast.hidden = true;
  }, 2500);
}

async function copyText(text, successMessage) {
  try {
    let copied = false;
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch (clipboardError) {
        console.warn("Clipboard API bị chặn, đang thử phương án dự phòng:", clipboardError);
      }
    }

    if (!copied) {
      const input = document.createElement("textarea");
      input.value = text;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.focus();
      input.select();
      copied = document.execCommand("copy");
      input.remove();
      if (!copied) throw new Error("Clipboard copy command was rejected.");
    }

    if (bankDialog.open) showBankToast(successMessage);
    else showToast(successMessage);
    return true;
  } catch (error) {
    console.error("Không thể sao chép vào clipboard:", error);
    if (bankDialog.open) showBankToast("Không thể sao chép. Vui lòng thử lại.", true);
    else showToast("Không thể sao chép. Vui lòng thử lại.", true);
    return false;
  }
}

document.querySelectorAll("[data-copy]").forEach((button) => {
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    playClickSound();
    copyText(button.dataset.copy, button.dataset.copyMessage || "Đã sao chép!");
  });
});

// Thú cưng bật nhảy và phát trái tim pixel khi được chạm.
const mascotRow = document.querySelector(".mascot-row");
document.querySelectorAll(".pet-button").forEach((pet) => {
  pet.addEventListener("click", () => {
    pet.classList.remove("is-jumping");
    void pet.offsetWidth;
    pet.classList.add("is-jumping");
    playClickSound("pet");

    const heart = document.createElement("i");
    heart.className = "nes-icon heart is-small heart-particle";
    heart.setAttribute("aria-hidden", "true");
    heart.style.left = `${pet.offsetLeft + pet.offsetWidth / 2 - 7 + (Math.random() * 18 - 9)}px`;
    heart.style.bottom = "9px";
    mascotRow.appendChild(heart);
    heart.addEventListener("animationend", () => heart.remove(), { once: true });
  });
});

document.querySelectorAll(".pet-button").forEach((pet) => {
  pet.addEventListener("animationend", () => pet.classList.remove("is-jumping"));
});

// Mã QR của trang hiện tại.
const pageQrDialog = document.getElementById("page-qr-dialog");
const pageQrContainer = document.getElementById("page-qr-code");
let pageQrGenerated = false;

document.getElementById("qr-open").addEventListener("click", () => {
  const currentUrl = window.location.href;
  document.getElementById("page-qr-url").textContent = currentUrl;

  if (!pageQrGenerated) {
    if (typeof window.QRCode === "function") {
      new window.QRCode(pageQrContainer, {
        text: currentUrl,
        width: 200,
        height: 200,
        colorDark: "#12131f",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      pageQrContainer.textContent = "Không tải được thư viện QR. Hãy sao chép địa chỉ trang.";
      pageQrContainer.style.color = "#12131f";
    }
    pageQrGenerated = true;
  }

  pageQrDialog.showModal();
});

// Cấu hình hiển thị QR, tên tài khoản và ứng dụng của từng ngân hàng.
const banks = {
  mb: {
    name: "MB Bank",
    bankCode: "MB",
    account: "472005472005",
    appUrl: "https://dl.vietqr.io/pay?app=mb",
    successMessage: "Đã sao chép STK MB Bank!"
  },
  vcb: {
    name: "Vietcombank",
    bankCode: "VCB",
    account: "9988305473",
    appUrl: "https://dl.vietqr.io/pay?app=vcb",
    successMessage: "Đã sao chép STK Vietcombank!"
  }
};

const bankDialog = document.getElementById("bank-dialog");
const bankQrImage = document.getElementById("bank-qr-image");
const bankQrError = document.getElementById("bank-qr-error");
let selectedBank;

document.querySelectorAll("[data-bank]").forEach((button) => {
  button.addEventListener("click", async () => {
    selectedBank = banks[button.dataset.bank];
    if (!selectedBank) return;

    const accountName = "PHAM NGUYEN HAI THANH";
    const qrUrl = `https://img.vietqr.io/image/${selectedBank.bankCode}-${selectedBank.account}-compact2.png?accountName=${encodeURIComponent(accountName)}`;
    document.getElementById("bank-dialog-name").textContent = selectedBank.name;
    document.getElementById("bank-account-number").textContent = `STK: ${selectedBank.account}`;
    document.getElementById("bank-app-link").href = selectedBank.appUrl;
    bankQrError.hidden = true;
    bankQrImage.hidden = false;
    bankQrImage.alt = `Mã VietQR ${selectedBank.name}, số tài khoản ${selectedBank.account}`;
    bankQrImage.src = qrUrl;
    bankDialog.showModal();
    await copyText(selectedBank.account, selectedBank.successMessage);
  });
});

bankQrImage.addEventListener("error", () => {
  bankQrImage.hidden = true;
  bankQrError.hidden = false;
});

document.getElementById("bank-copy-button").addEventListener("click", () => {
  if (selectedBank) copyText(selectedBank.account, selectedBank.successMessage);
});

// Đóng modal bằng nút, phím Escape hoặc thao tác vào vùng nền.
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    document.getElementById(button.dataset.closeDialog).close();
  });
});

[pageQrDialog, bankDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
});
