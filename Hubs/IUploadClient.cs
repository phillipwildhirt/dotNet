using dotNet.Contracts;

namespace dotNet.Hubs;

public interface IUploadClient
{
    Task UploadStarted(UploadStartedEvent notification);
    Task UploadProgress(UploadProgressEvent notification);
    Task UploadCompleted(UploadCompletedEvent notification);
    Task UploadFinished(UploadFinishedEvent notification);
}
