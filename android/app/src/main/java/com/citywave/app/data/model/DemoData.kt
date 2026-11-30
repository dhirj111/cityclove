package com.citywave.app.data.model

object DemoData {

    val currentUser = User(
        id = "demo_user_1",
        username = "demo_user",
        displayName = "Demo User",
        city = "Indore",
        avatar = "https://api.dicebear.com/7.x/bottts/svg?seed=demo_user",
        role = "user",
        trustScore = 95,
        isAnonymous = false,
        joinedRooms = emptyList(),
        followers = 120,
        following = 45,
        bio = "Exploring the city in offline mode!",
        isFollowing = null,
        createdAt = "2023-10-25T10:00:00Z"
    )

    val demoAuthData = AuthData(
        user = currentUser,
        accessToken = "demo_token_12345"
    )

    val users = mutableListOf(
        currentUser,
        User(id = "u2", username = "sarah_k", displayName = "Sarah K.", city = "Indore", avatar = "https://api.dicebear.com/7.x/bottts/svg?seed=sarah", role="user", trustScore = 80, isAnonymous=false, joinedRooms=emptyList(), followers = 300, following = 10, bio = "Coffee lover", isFollowing = false, createdAt="2023-10-25T10:00:00Z"),
        User(id = "u3", username = "rajesh_m", displayName = "Rajesh M", city = "Indore", avatar = "https://api.dicebear.com/7.x/bottts/svg?seed=rajesh", role="user", trustScore = 60, isAnonymous=false, joinedRooms=emptyList(), followers = 50, following = 100, bio = "Tech enthusiast", isFollowing = true, createdAt="2023-10-25T10:00:00Z")
    )

    val rooms = mutableListOf(
        Room(id = "r1", name = "Indore Foodies", slug = "indore-foodies", description = "Best street food spots in Indore", icon = "🍔", city="Indore", memberCount = 15000, postCount=1200, todayPostCount=50, isJoined = true, isHot=true),
        Room(id = "r2", name = "Tech Meetups", slug = "tech-meetups", description = "Local developer gatherings", icon = "💻", city="Indore", memberCount = 420, postCount=80, todayPostCount=2, isJoined = false, isHot=false),
        Room(id = "r3", name = "Morning Cyclists", slug = "morning-cyclists", description = "Daily rides around the city", icon = "🚴", city="Indore", memberCount = 120, postCount=50, todayPostCount=10, isJoined = true, isHot=false),
        Room(id = "r4", name = "Startup Ideas", slug = "startups", description = "Pitch and discuss", icon = "💡", city="Indore", memberCount = 890, postCount=300, todayPostCount=5, isJoined = false, isHot=true)
    )

    val posts = mutableListOf(
        Post(
            id = "p1",
            content = "Just tried the new Poha stall near Palasia. Absolutely amazing! 🤤",
            type = "text",
            author = PostAuthor(id=users[1].id, username=users[1].username, displayName=users[1].displayName, avatar=users[1].avatar, role=users[1].role),
            room = PostRoom(id=rooms[0].id, name=rooms[0].name, slug=rooms[0].slug),
            likes = emptyList(),
            createdAt = "2023-10-25T10:00:00Z",
            likeCount = 45,
            commentCount = 12,
            isLiked = false,
            isBookmarked = false,
            isAnonymous = false,
            imageUrl = "https://images.unsplash.com/photo-1513442542250-854d436a73f2?w=800&q=80"
        ),
        Post(
            id = "p2",
            content = "Anyone heading to the tech conference tomorrow?",
            type = "text",
            author = PostAuthor(id=users[2].id, username=users[2].username, displayName=users[2].displayName, avatar=users[2].avatar, role=users[2].role),
            room = PostRoom(id=rooms[1].id, name=rooms[1].name, slug=rooms[1].slug),
            likes = emptyList(),
            createdAt = "2023-10-25T09:30:00Z",
            likeCount = 8,
            commentCount = 3,
            isLiked = true,
            isBookmarked = false,
            isAnonymous = false,
            imageUrl = null
        ),
        Post(
            id = "p3",
            content = "Beautiful sunrise today during our morning ride! 🌅",
            type = "text",
            author = PostAuthor(id=users[1].id, username=users[1].username, displayName=users[1].displayName, avatar=users[1].avatar, role=users[1].role),
            room = PostRoom(id=rooms[2].id, name=rooms[2].name, slug=rooms[2].slug),
            likes = emptyList(),
            createdAt = "2023-10-25T06:00:00Z",
            likeCount = 120,
            commentCount = 5,
            isLiked = false,
            isBookmarked = true,
            isAnonymous = false,
            imageUrl = "https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?w=800&q=80"
        )
    )

    val notifications = mutableListOf(
        Notification(
            id = "n1",
            type = "follow",
            message = "started following you",
            sender = NotificationSender(id=users[1].id, username=users[1].username, displayName=users[1].displayName, avatar=users[1].avatar),
            post = null,
            createdAt = "2023-10-25T09:00:00Z",
            isRead = false,
            previewText = null
        ),
        Notification(
            id = "n2",
            type = "like",
            message = "liked your post",
            sender = NotificationSender(id=users[2].id, username=users[2].username, displayName=users[2].displayName, avatar=users[2].avatar),
            post = PostRef(id="p1"),
            createdAt = "2023-10-24T18:00:00Z",
            isRead = true,
            previewText = "Just tried the new Poha stall..."
        ),
        Notification(
            id = "n3",
            type = "breaking_news",
            message = "Heavy rain alert in your area",
            sender = null,
            post = null,
            createdAt = "2023-10-24T12:00:00Z",
            isRead = false,
            previewText = "Please drive safely and avoid waterlogged areas."
        )
    )
}
