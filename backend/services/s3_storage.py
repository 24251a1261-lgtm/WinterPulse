import os
import boto3
from botocore.config import Config


S3_ENDPOINT = os.getenv(
    "WINTERPULSE_S3_ENDPOINT",
    "http://localhost:4566"
)

S3_BUCKET = os.getenv(
    "WINTERPULSE_S3_BUCKET",
    "winterpulse-reports"
)


def get_s3_client():
    return boto3.client(
        "s3",
        endpoint_url=S3_ENDPOINT,
        region_name="us-east-1",
        aws_access_key_id=os.getenv(
            "AWS_ACCESS_KEY_ID", "test"
        ),
        aws_secret_access_key=os.getenv(
            "AWS_SECRET_ACCESS_KEY", "test"
        ),
        config=Config(
            signature_version="s3v4",
            s3={"addressing_style": "path"}
        )
    )


def upload_report(filename: str, content: str, content_type: str):
    client = get_s3_client()

    response = client.put_object(
        Bucket=S3_BUCKET,
        Key=filename,
        Body=content.encode("utf-8"),
        ContentType=content_type
    )

    return {
        "message": "Report uploaded successfully",
        "bucket": S3_BUCKET,
        "key": filename,
        "etag": response.get("ETag"),
        "storage": "LocalStack S3"
    }