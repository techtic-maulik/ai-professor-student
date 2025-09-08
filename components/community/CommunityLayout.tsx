"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useTranslation } from "react-i18next";
import { Users, MessageSquare } from "lucide-react";
import { getAvatarUrl } from "@/lib/avatar-utils";
import { useCommunity } from "./CommunityProvider";
import { ChatInterface } from "./ChatInterface";
import { ForumInterface } from "./ForumInterface";

interface User {
  _id: string;
  first_name?: string;
  last_name?: string;
  email: string;
  role: "PROFESSOR" | "STUDENT" | "SCHOOL_ADMIN" | "SUPER_ADMIN";
  avatar?: string;
  profile_pic?: string;
}

interface ForumPost {
  id: string;
  title: string;
  content: string;
  author: {
    name: string;
    avatar: string;
    role: string;
  };
  timestamp: string;
  category: string;
  tags: string[];
  likes: number;
  replies: number;
  views: number;
  isPinned: boolean;
  isResolved: boolean;
  cohort?: string;
}

interface CommunityLayoutProps {
  locale: string;
  schoolId?: string;
}

export function CommunityLayout({
  locale,
  schoolId = "507f1f77bcf86cd799439011",
}: CommunityLayoutProps) {
  const { t } = useTranslation();
  const {
    activeTab,
    searchTerm,
    selectedCategory,
    sortBy,
    conversations,
    selectedConversation,
    messages,
    isLoading,
    currentUser,
    onlineUsers,
    typingUsers,
    isConnected,
    userSearchTerm,
    availableUsers,
    isSearchingUsers,
    setActiveTab,
    setSearchTerm,
    setSelectedCategory,
    setSortBy,
    handleSendMessage,
    handleDeleteMessage,
    handleTyping,
    handleUserSelect,
    setUserSearchTerm,
    debouncedSearchUsers,
    showForum,
    showChat,
  } = useCommunity();

  // Convert conversations to users for display
  const conversationUsers: User[] = conversations.map((conv) => ({
    _id: conv.conversation_user._id,
    first_name: conv.conversation_user.first_name,
    last_name: conv.conversation_user.last_name,
    email: conv.conversation_user.email || "",
    role: conv.conversation_user.role as any,
    avatar: "/placeholder.svg",
    profile_pic: conv.conversation_user.profile_pic,
  }));

  const filteredUsers = conversationUsers.filter((user) => {
    if (user._id === currentUser?.id) {
      return false;
    }

    const matchesSearch =
      user.first_name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
      user.last_name?.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(userSearchTerm.toLowerCase());

    return matchesSearch;
  });

  // Sample forum posts - you can replace this with real data
  const forumPosts: ForumPost[] = [
    {
      id: "1",
      title: "Understanding Cognitive Dissonance in Real-World Scenarios",
      content:
        "I've been studying cognitive dissonance theory and I'm curious about how it manifests in everyday situations. Can anyone share examples or discuss how this concept applies to consumer behavior?",
      author: {
        name: "Sarah Chen",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Student",
      },
      timestamp: "2 hours ago",
      category: "Cognitive Psychology",
      tags: ["cognitive-dissonance", "theory", "real-world"],
      likes: 12,
      replies: 8,
      views: 156,
      isPinned: false,
      isResolved: false,
      cohort: "Fall 2024",
    },
    {
      id: "2",
      title: "Study Group Formation for Social Psychology Module",
      content:
        "Looking to form a study group for the upcoming Social Psychology module. We can meet weekly to discuss concepts, share notes, and prepare for assessments together.",
      author: {
        name: "Mike Johnson",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Student",
      },
      timestamp: "4 hours ago",
      category: "Study Groups",
      tags: ["study-group", "social-psychology", "collaboration"],
      likes: 18,
      replies: 15,
      views: 203,
      isPinned: true,
      isResolved: false,
      cohort: "Fall 2024",
    },
    {
      id: "3",
      title: "Research Methodology: Choosing the Right Statistical Test",
      content:
        "I'm working on my research project and struggling to determine which statistical test would be most appropriate for my data. The study involves comparing means across three groups with continuous data.",
      author: {
        name: "Emily Rodriguez",
        avatar: "/placeholder.svg?height=40&width=40",
        role: "Student",
      },
      timestamp: "1 day ago",
      category: "Research Methods",
      tags: ["statistics", "research", "methodology"],
      likes: 25,
      replies: 12,
      views: 289,
      isPinned: false,
      isResolved: true,
      cohort: "Fall 2024",
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      <div className="px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {t("community.community_hub")}
          </h1>
          <p className="text-gray-600">{t("community.connect_with_peers")}</p>
        </div>

        <TooltipProvider>
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-6"
          >
            <TabsList className="grid w-full grid-cols-2">
              {showForum && (
                <TabsTrigger value="forum" className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  {t("community.forum")}
                </TabsTrigger>
              )}
              {showChat && (
                <TabsTrigger
                  value="discussions"
                  className="flex items-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  {t("community.discussions")}
                </TabsTrigger>
              )}
            </TabsList>

            {showForum && (
              <TabsContent value="forum" className="space-y-6">
                <ForumInterface
                  searchTerm={searchTerm}
                  selectedCategory={selectedCategory}
                  sortBy={sortBy}
                  onSearchChange={setSearchTerm}
                  onCategoryChange={setSelectedCategory}
                  onSortChange={setSortBy}
                  onCreatePost={() => console.log("Create post clicked")}
                  posts={forumPosts}
                  schoolId={schoolId}
                />
              </TabsContent>
            )}

            {showChat && (
              <TabsContent value="discussions" className="space-y-6">
                <div className="flex justify-between items-center">
                  <h2 className="text-xl font-semibold">
                    {t("community.your_discussions")}
                  </h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Available Users List */}
                  <div className="lg:col-span-1">
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-semibold">
                            {t("community.your_conversations")}
                          </h3>
                        </div>

                        {/* Search */}
                        <div className="mb-4">
                          <Input
                            placeholder={t("community.search_conversations")}
                            value={userSearchTerm}
                            onChange={(e) => {
                              setUserSearchTerm(e.target.value);
                              debouncedSearchUsers(e.target.value);
                            }}
                            className="w-full"
                          />
                        </div>

                        {isSearchingUsers ? (
                          <div className="text-center py-8">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                            <p className="text-sm text-gray-500">
                              {t("community.searching_users")}
                            </p>
                          </div>
                        ) : filteredUsers.length === 0 &&
                          availableUsers.length === 0 ? (
                          <div className="text-center py-8">
                            <Users className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                            <p className="text-sm text-gray-500">
                              {userSearchTerm.trim()
                                ? t("community.no_users_found")
                                : t("community.no_conversations_found")}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {/* Show conversations first */}
                            {filteredUsers.map((user) => (
                              <div
                                key={user._id}
                                onClick={() => handleUserSelect(user)}
                                className={`py-3 px-2 rounded-lg cursor-pointer transition-colors ${
                                  selectedConversation?.conversation_user
                                    ._id === user._id
                                    ? "bg-blue-50 border border-blue-200"
                                    : "hover:bg-gray-50"
                                }`}
                              >
                                <div className="flex items-center space-x-3">
                                  <div className="relative">
                                    <Avatar className="w-8 h-8">
                                      <AvatarImage
                                        src={
                                          user.profile_pic
                                            ? `${
                                                process.env
                                                  .NEXT_PUBLIC_API_BASE_URL ||
                                                "https://api.ai-professor.websitetestingbox.com"
                                              }/${user.profile_pic}`
                                            : getAvatarUrl(
                                                user.first_name,
                                                user.last_name
                                              ) || "/placeholder.svg"
                                        }
                                      />
                                      <AvatarFallback className="text-sm">
                                        {user.first_name?.[0] ||
                                          user.email?.[0] ||
                                          "U"}
                                      </AvatarFallback>
                                    </Avatar>
                                    {/* Online indicator with tooltip */}
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <div
                                          className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
                                            onlineUsers.has(user._id)
                                              ? "bg-green-500"
                                              : "bg-gray-400"
                                          }`}
                                        />
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        <span>
                                          {onlineUsers.has(user._id)
                                            ? "Online"
                                            : "Offline"}
                                        </span>
                                      </TooltipContent>
                                    </Tooltip>
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between">
                                      <h4 className="font-medium text-sm truncate">
                                        {user.first_name && user.last_name
                                          ? `${user.first_name} ${user.last_name}`
                                          : user.email}
                                      </h4>
                                      <div className="flex items-center space-x-2">
                                        {(() => {
                                          const conversation =
                                            conversations.find(
                                              (conv) =>
                                                conv.conversation_user._id ===
                                                user._id
                                            );
                                          const unreadCount =
                                            conversation?.unread_count || 0;
                                          const isCurrentlySelected =
                                            selectedConversation
                                              ?.conversation_user._id ===
                                            user._id;
                                          return (
                                            <>
                                              {unreadCount > 0 &&
                                                !isCurrentlySelected && (
                                                  <Badge className="bg-red-500 text-white text-xs px-1.5 py-0.5 min-w-[18px] h-[18px] flex items-center justify-center">
                                                    {unreadCount > 99
                                                      ? "99+"
                                                      : unreadCount}
                                                  </Badge>
                                                )}
                                              <Badge
                                                variant="outline"
                                                className="text-[10px] capitalize"
                                              >
                                                {t(
                                                  `community.roles.${
                                                    user.role?.toLowerCase() ||
                                                    "student"
                                                  }`
                                                )}
                                              </Badge>
                                            </>
                                          );
                                        })()}
                                      </div>
                                    </div>
                                    <p className="text-xs text-gray-500 truncate mt-1">
                                      {(() => {
                                        const conversation = conversations.find(
                                          (conv) =>
                                            conv.conversation_user._id ===
                                            user._id
                                        );

                                        if (
                                          conversation &&
                                          conversation.last_message.message
                                        ) {
                                          return conversation.last_message
                                            .message;
                                        }
                                        return user.email;
                                      })()}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}

                            {/* Show search results */}
                            {availableUsers.length > 0 && (
                              <>
                                <div className="border-t pt-4 mt-4">
                                  <h4 className="text-sm font-medium text-gray-700 mb-3">
                                    {t("community.search_results")}
                                  </h4>
                                </div>
                                {availableUsers.map((user) => (
                                  <div
                                    key={user._id}
                                    onClick={() => handleUserSelect(user)}
                                    className="py-3 px-2 rounded-lg cursor-pointer transition-colors hover:bg-gray-50"
                                  >
                                    <div className="flex items-center space-x-3">
                                      <div className="relative">
                                        <Avatar className="w-10 h-10">
                                          <AvatarImage
                                            src={
                                              user.profile_pic
                                                ? `${
                                                    process.env
                                                      .NEXT_PUBLIC_API_BASE_URL ||
                                                    "https://api.ai-professor.websitetestingbox.com"
                                                  }/${user.profile_pic}`
                                                : getAvatarUrl(
                                                    user.first_name,
                                                    user.last_name
                                                  ) || "/placeholder.svg"
                                            }
                                          />
                                          <AvatarFallback className="text-sm">
                                            {user.first_name?.[0] ||
                                              user.email?.[0] ||
                                              "U"}
                                          </AvatarFallback>
                                        </Avatar>
                                        {/* Online indicator with tooltip */}
                                        <Tooltip>
                                          <TooltipTrigger asChild>
                                            <div
                                              className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-white ${
                                                onlineUsers.has(user._id)
                                                  ? "bg-green-500"
                                                  : "bg-gray-400"
                                              }`}
                                            />
                                          </TooltipTrigger>
                                          <TooltipContent>
                                            <span>
                                              {onlineUsers.has(user._id)
                                                ? "Online"
                                                : "Offline"}
                                            </span>
                                          </TooltipContent>
                                        </Tooltip>
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between">
                                          <h4 className="font-medium text-sm truncate">
                                            {user.first_name && user.last_name
                                              ? `${user.first_name} ${user.last_name}`
                                              : user.email}
                                          </h4>
                                          <Badge
                                            variant="outline"
                                            className="text-xs capitalize"
                                          >
                                            {t(
                                              `community.roles.${
                                                user.role?.toLowerCase() ||
                                                "student"
                                              }`
                                            )}
                                          </Badge>
                                        </div>
                                        <p className="text-xs text-gray-500 truncate mt-1">
                                          {user.email}
                                        </p>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>

                  {/* Chat Interface */}
                  <div className="lg:col-span-2">
                    <Card>
                      <CardContent className="p-0">
                        <ChatInterface
                          selectedConversation={selectedConversation}
                          messages={messages}
                          onSendMessage={handleSendMessage}
                          onDeleteMessage={handleDeleteMessage}
                          onTyping={handleTyping}
                          currentUser={currentUser}
                          onlineUsers={onlineUsers}
                          typingUsers={typingUsers}
                          isLoading={isLoading}
                          locale={locale}
                          isConnected={isConnected}
                        />
                      </CardContent>
                    </Card>
                  </div>
                </div>
              </TabsContent>
            )}
          </Tabs>
        </TooltipProvider>
      </div>
    </div>
  );
}
