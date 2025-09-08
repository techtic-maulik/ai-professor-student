# Community API Endpoints

## Overview

This document describes the API endpoints available for the community forum functionality, including discussions and replies.

## Base URL

```
/api/community
```

## Authentication

All endpoints require authentication via Bearer token in the Authorization header or token cookie.

## Endpoints

### Replies

#### Update Reply (PATCH)

**Endpoint:** `PATCH /api/community/replies/{id}`

**Description:** Update an existing forum reply with new content and mentions.

**Request Body:**

```json
{
  "content": "Updated reply: I have found that using motivational interviewing techniques works well with resistant patients...",
  "mentions": ["@john.doe", "@jane.smith", "@new.user"]
}
```

**Parameters:**

- `id` (path parameter): The ID of the reply to update

**Response:**

```json
{
  "success": true,
  "message": "Reply updated successfully",
  "data": {
    "_id": "reply_id",
    "content": "Updated reply content...",
    "mentions": ["@john.doe", "@jane.smith", "@new.user"],
    "updated_at": "2024-01-01T00:00:00.000Z"
    // ... other reply fields
  }
}
```

**Status Codes:**

- `200`: Reply updated successfully
- `400`: Bad request (missing content)
- `401`: Unauthorized (missing or invalid token)
- `404`: Reply not found
- `500`: Internal server error

#### Update Reply (PUT) - Alternative

**Endpoint:** `PUT /api/community/replies/{id}`

**Description:** Alternative method to update a reply (maintains backward compatibility).

**Request Body:** Same as PATCH endpoint

**Response:** Same as PATCH endpoint

#### Delete Reply

**Endpoint:** `DELETE /api/community/replies/{id}`

**Description:** Delete an existing forum reply.

**Parameters:**

- `id` (path parameter): The ID of the reply to delete

**Response:**

```json
{
  "success": true,
  "message": "Reply deleted successfully"
}
```

**Status Codes:**

- `200`: Reply deleted successfully
- `401`: Unauthorized (missing or invalid token)
- `404`: Reply not found
- `500`: Internal server error

## Usage Examples

### Update a Reply using PATCH

```typescript
const response = await fetch("/api/community/replies/123", {
  method: "PATCH",
  headers: {
    "Content-Type": "application/json",
    Authorization: "Bearer your-token-here",
  },
  body: JSON.stringify({
    content: "Updated reply content...",
    mentions: ["@user1", "@user2"],
  }),
});

const result = await response.json();
```

### Update a Reply using PUT (backward compatibility)

```typescript
const response = await fetch("/api/community/replies/123", {
  method: "PUT",
  headers: {
    "Content-Type": "application/json",
    Authorization: "Bearer your-token-here",
  },
  body: JSON.stringify({
    content: "Updated reply content...",
    mentions: ["@user1", "@user2"],
  }),
});

const result = await response.json();
```

## Notes

- The PATCH endpoint is the preferred method for updating replies
- The PUT endpoint is maintained for backward compatibility
- Both endpoints accept the same request body format
- Content field is required for both update endpoints
- Mentions field is optional and defaults to an empty array if not provided
- All endpoints proxy to the backend API at `NEXT_PUBLIC_API_URL`
