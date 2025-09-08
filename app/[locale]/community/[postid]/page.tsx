"use client";

import { DiscussionDetail } from "@/components/community/DiscussionDetail";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { communityService } from "@/services/community.service";
import { toast } from "sonner";

export default function DiscussionPage() {
  const params = useParams();
  const router = useRouter();
  const discussionId = params.postid as string;
  const [isLoading, setIsLoading] = useState(true);
  const [discussion, setDiscussion] = useState(null);

  useEffect(() => {
    const loadDiscussion = async () => {
      try {
        setIsLoading(true);
        const discussionData = await communityService.getDiscussion(
          discussionId
        );
        setDiscussion(discussionData);
      } catch (error: any) {
        toast.error(error.message || "Failed to load discussion");
        // Redirect back to community page if discussion not found
        router.push(`/${params.locale}/community`);
      } finally {
        setIsLoading(false);
      }
    };

    if (discussionId) {
      loadDiscussion();
    }
  }, [discussionId, router]);

  const handleBack = () => {
    router.push(`/${params.locale}/community`);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading discussion...</p>
        </div>
      </div>
    );
  }

  if (!discussion) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-600">Discussion not found</p>
        <button
          onClick={handleBack}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Go Back to Community
        </button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-6">
      <DiscussionDetail discussionId={discussionId} onBack={handleBack} />
    </div>
  );
}
