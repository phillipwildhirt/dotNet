"use strict";

const form = document.getElementById("upload-form");
const input = document.getElementById("upload-text");
const button = document.getElementById("upload-button");
const status = document.getElementById("connection-status");
const uploads = document.getElementById("uploads");

if (!window.signalR) {
    button.disabled = true;
    status.textContent = "Could not load SignalR. Check your internet connection and reload.";
} else {
    const connection = new signalR.HubConnectionBuilder()
        .withUrl("/hubs/upload", {
            transport: signalR.HttpTransportType.WebSockets
        })
        .configureLogging(signalR.LogLevel.Warning)
        .build();

    const cards = new Map();
    let busy = false;
    let finished = false;
    let stopTask = null;

    function getCard(uploadId) {
        if (cards.has(uploadId)) {
            return cards.get(uploadId);
        }

        const article = document.createElement("article");
        const title = document.createElement("h3");
        title.textContent = `Upload ${uploadId.slice(0, 8)}`;
        const text = document.createElement("p");
        text.className = "upload-text";
        const progress = document.createElement("progress");
        progress.max = 100;
        progress.value = 0;
        progress.setAttribute("aria-label", `Progress for upload ${uploadId.slice(0, 8)}`);
        const message = document.createElement("p");
        message.setAttribute("role", "status");
        article.append(title, text, progress, message);
        uploads.prepend(article);

        const card = { text, progress, message };
        cards.set(uploadId, card);
        return card;
    }

    // Register handlers before connecting so no initial events are missed.
    connection.on("UploadStarted", (event) => {
        const card = getCard(event.uploadId);
        card.text.textContent = event.text;
        card.message.textContent = "Starting...";
    });

    connection.on("UploadProgress", (event) => {
        const card = getCard(event.uploadId);
        card.progress.value = event.percent;
        card.message.textContent = `${event.percent}% — ${event.message}`;
    });

    connection.on("UploadCompleted", (event) => {
        const card = getCard(event.uploadId);
        card.progress.value = 100;
        card.message.textContent = event.message;
        card.message.className = "celebration";
    });

    connection.on("UploadFinished", () => {
        finished = true;
        status.textContent = "Upload complete — closing connection...";
        // Defer shutdown until this event handler has returned. Closing the
        // connection can reject the pending invoke even after successful work.
        stopTask = new Promise((resolve) => window.setTimeout(resolve, 0))
            .then(() => connection.stop());
    });

    connection.onclose((error) => {
        status.textContent = error
            ? `Connection lost: ${error.message}`
            : finished
                ? "🎉 Finished and disconnected. Ready for another upload."
                : "Disconnected.";
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        if (busy) return;

        const text = input.value;
        if (!text.trim() || text.length > 4000) {
            status.textContent = "Enter between 1 and 4,000 characters of non-blank text.";
            return;
        }

        busy = true;
        finished = false;
        stopTask = null;
        button.disabled = true;
        input.disabled = true;
        cards.clear();
        uploads.replaceChildren();

        try {
            status.textContent = "Connecting via WebSocket...";
            await connection.start();
            status.textContent = "Connected — simulating upload...";
            await connection.invoke("UploadText", text);
        } catch (error) {
            if (!finished) {
                status.textContent = `Upload failed: ${error.message}`;
            }
        } finally {
            try {
                await (stopTask ?? connection.stop());
            } catch (error) {
                status.textContent = `Could not close connection: ${error.message}`;
            } finally {
                busy = false;
                button.disabled = false;
                input.disabled = false;
                input.focus();
            }
        }
    });
}
