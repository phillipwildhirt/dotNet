namespace dotNet.Contracts;

public sealed record UploadStartedEvent(string UploadId, string Text);

public sealed record UploadProgressEvent(string UploadId, int Percent, string Message);

public sealed record UploadCompletedEvent(string UploadId, string Message);

public sealed record UploadFinishedEvent(string UploadId);
