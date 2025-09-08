import { type NextRequest, NextResponse } from "next/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token =
      request.headers.get("authorization") ||
      request.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "No token provided" },
        { status: 401 }
      );
    }

    const discussionId = params.id;
    const body = await request.json();
    const {
      title,
      content,
      type,
      tags,
      mentions,
      meeting_link,
      meeting_platform,
      meeting_scheduled_at,
      meeting_duration_minutes,
    } = body;

    // Validate required fields
    if (!title && !content && !type && !tags && !meeting_link) {
      return NextResponse.json(
        { message: "At least one field must be provided for update" },
        { status: 400 }
      );
    }

    // Validate and clean mentions array
    let cleanMentions: string[] = [];
    if (mentions && Array.isArray(mentions)) {
      cleanMentions = mentions
        .filter((mention) => mention != null && mention !== undefined)
        .map((mention) => String(mention).trim())
        .filter((mention) => mention.length > 0);
    }

    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://23.239.4.160:5000";

    const response = await fetch(
      `${apiUrl}/api/community/discussions/${discussionId}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          content,
          type,
          tags: tags || [],
          mentions: cleanMentions,
          meeting_link,
          meeting_platform,
          meeting_scheduled_at,
          meeting_duration_minutes,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Update discussion error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token =
      request.headers.get("authorization") ||
      request.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "No token provided" },
        { status: 401 }
      );
    }

    const discussionId = params.id;
    const body = await request.json();
    const {
      title,
      content,
      type,
      tags,
      mentions,
      meeting_link,
      meeting_platform,
      meeting_scheduled_at,
      meeting_duration_minutes,
    } = body;

    // Validate required fields
    if (!title && !content && !type && !tags && !meeting_link) {
      return NextResponse.json(
        { message: "At least one field must be provided for update" },
        { status: 400 }
      );
    }

    // Validate and clean mentions array
    let cleanMentions: string[] = [];
    if (mentions && Array.isArray(mentions)) {
      cleanMentions = mentions
        .filter((mention) => mention != null && mention !== undefined)
        .map((mention) => String(mention).trim())
        .filter((mention) => mention.length > 0);
    }

    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://23.239.4.160:5000";

    const response = await fetch(
      `${apiUrl}/api/community/discussions/${discussionId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          content,
          type,
          tags: tags || [],
          mentions: cleanMentions,
          meeting_link,
          meeting_platform,
          meeting_scheduled_at,
          meeting_duration_minutes,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Update discussion error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const token =
      request.headers.get("authorization") ||
      request.cookies.get("token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "No token provided" },
        { status: 401 }
      );
    }

    const discussionId = params.id;
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://23.239.4.160:5000";

    const response = await fetch(
      `${apiUrl}/api/community/discussions/${discussionId}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: token.startsWith("Bearer ")
            ? token
            : `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Delete discussion error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
