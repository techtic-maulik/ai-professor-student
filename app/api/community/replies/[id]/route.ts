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

    const replyId = params.id;
    const body = await request.json();
    const { content, mentions } = body;

    if (!content) {
      return NextResponse.json(
        { message: "Content is required" },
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

    const response = await fetch(`${apiUrl}/api/community/replies/${replyId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
      },
      body: JSON.stringify({
        content,
        mentions: cleanMentions,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Update reply error:", error);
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

    const replyId = params.id;
    const body = await request.json();
    const { content, mentions } = body;

    if (!content) {
      return NextResponse.json(
        { message: "Content is required" },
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

    const response = await fetch(`${apiUrl}/api/community/replies/${replyId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
      },
      body: JSON.stringify({
        content,
        mentions: cleanMentions,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Update reply error:", error);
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

    const replyId = params.id;
    const apiUrl =
      process.env.NEXT_PUBLIC_API_URL || "http://23.239.4.160:5000";

    const response = await fetch(`${apiUrl}/api/community/replies/${replyId}`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status });
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Delete reply error:", error);
    return NextResponse.json(
      { message: "Internal server error" },
      { status: 500 }
    );
  }
}
