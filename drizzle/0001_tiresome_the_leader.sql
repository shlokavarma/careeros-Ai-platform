CREATE TABLE `chatMessages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`role` enum('user','assistant') NOT NULL,
	`content` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `chatMessages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `discoveries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`answers` json,
	`traits` json,
	`results` json,
	`summary` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `discoveries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `interviews` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`role` varchar(140) NOT NULL,
	`interviewType` enum('technical','hr','behavioral','mixed') NOT NULL,
	`difficulty` enum('beginner','intermediate','advanced') NOT NULL,
	`questions` json,
	`answers` json,
	`feedback` json,
	`overallScore` int,
	`status` enum('in_progress','completed') NOT NULL DEFAULT 'in_progress',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `interviews_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `jobAnalyses` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`role` varchar(160) NOT NULL,
	`company` varchar(160),
	`jobDescription` text NOT NULL,
	`analysis` json,
	`matchScore` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `jobAnalyses_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `milestones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roadmapId` int NOT NULL,
	`userId` int NOT NULL,
	`stage` enum('beginner','intermediate','advanced') NOT NULL,
	`title` varchar(200) NOT NULL,
	`description` text,
	`type` enum('skill','project','certification','action') NOT NULL,
	`skillSlug` varchar(80),
	`week` int NOT NULL DEFAULT 1,
	`status` enum('todo','done') NOT NULL DEFAULT 'todo',
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `milestones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `opportunityTracking` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`opportunitySlug` varchar(100) NOT NULL,
	`status` enum('saved','applied','interviewing','accepted','rejected') NOT NULL DEFAULT 'saved',
	`notes` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `opportunityTracking_id` PRIMARY KEY(`id`),
	CONSTRAINT `opportunity_tracking_unique` UNIQUE(`userId`,`opportunitySlug`)
);
--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`fullName` varchar(120) NOT NULL,
	`phone` varchar(24),
	`country` varchar(80),
	`city` varchar(80),
	`educationLevel` enum('high_school','diploma','undergraduate','postgraduate','graduate') NOT NULL,
	`degree` varchar(120),
	`specialization` varchar(120),
	`institution` varchar(160),
	`academicYear` int,
	`graduationYear` int,
	`cgpa` decimal(4,2),
	`percentage` decimal(5,2),
	`targetCareerSlug` varchar(80),
	`targetCareerTitle` varchar(120),
	`careerGoal` text,
	`weeklyHours` int NOT NULL DEFAULT 8,
	`linkedinUrl` varchar(255),
	`githubUrl` varchar(255),
	`bio` text,
	`onboardingComplete` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `profiles_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `projectIdeas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`careerSlug` varchar(80),
	`level` enum('beginner','intermediate','advanced') NOT NULL,
	`title` varchar(160) NOT NULL,
	`summary` text,
	`stack` json,
	`steps` json,
	`skills` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `projectIdeas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `resumes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`content` json,
	`atsScore` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `resumes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `roadmaps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`careerSlug` varchar(80) NOT NULL,
	`title` varchar(180) NOT NULL,
	`summary` text,
	`status` enum('active','archived') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `roadmaps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userProjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`summary` text,
	`level` enum('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
	`status` enum('idea','building','completed') NOT NULL DEFAULT 'idea',
	`techStack` json,
	`skills` json,
	`highlights` text,
	`githubUrl` varchar(255),
	`demoUrl` varchar(255),
	`origin` enum('ai_suggested','academic','personal') NOT NULL DEFAULT 'personal',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userProjects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `userSkills` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`skillSlug` varchar(80) NOT NULL,
	`proficiency` int NOT NULL DEFAULT 2,
	`evidence` enum('self_declared','project','certification','interview','work') NOT NULL DEFAULT 'self_declared',
	`note` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `userSkills_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_skill_unique` UNIQUE(`userId`,`skillSlug`)
);
--> statement-breakpoint
CREATE TABLE `weeklyGoals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`weekStart` varchar(10) NOT NULL,
	`title` varchar(200) NOT NULL,
	`detail` text,
	`module` varchar(40),
	`status` enum('todo','done') NOT NULL DEFAULT 'todo',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `weeklyGoals_id` PRIMARY KEY(`id`)
);
