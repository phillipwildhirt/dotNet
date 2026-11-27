using System.Globalization;
using System.Security.Cryptography;
using dotNet.Contracts;
using Microsoft.AspNetCore.SignalR;
using Microsoft.VisualBasic;

namespace dotNet.Hubs;

// Local demo: submitted text is visible to every connected client.
public sealed class UploadHub : Hub<IUploadClient>
{
    public async Task UploadText(string text)
    {
        if (string.IsNullOrWhiteSpace(text) || text.Length > 4000)
        {
            throw new HubException("Send between 1 and 4000 characters of non-blank text.");
        }

        var uploadId = Guid.NewGuid().ToString("N");
        var cancellationToken = Context.ConnectionAborted;
        cancellationToken.ThrowIfCancellationRequested();

        await Clients.All.UploadStarted(new UploadStartedEvent(uploadId, text));

        // Demo timing: longer text takes longer, independently of event frequency.
        var duration = TimeSpan.FromMilliseconds(1000 + text.Length * 2);
        await Clients.All.UploadProgress(new UploadProgressEvent(
            uploadId, 0, "Pretending to upload..."));

        var stopwatch = System.Diagnostics.Stopwatch.StartNew();
        int percent;
        do
        {
            await Task.Delay(Random.Shared.Next(50, 151), cancellationToken);

            percent = (int)Math.Clamp(
                stopwatch.Elapsed.TotalMilliseconds / duration.TotalMilliseconds * 100,
                0,
                100);

            cancellationToken.ThrowIfCancellationRequested();
            await Clients.All.UploadProgress(new UploadProgressEvent(
                uploadId,
                percent,
                percent < 100 ? "Pretending to upload..." : "Done!"));
        }
        while (percent < 100);

        cancellationToken.ThrowIfCancellationRequested();
        await Clients.All.UploadCompleted(new UploadCompletedEvent(
            uploadId,
            "🎉 Text uploaded! Confetti time!"));

        // The sender handles this event by calling connection.stop().
        // Other clients remain connected to observe future uploads.
        await Clients.Caller.UploadFinished(new UploadFinishedEvent(uploadId));
    }
}