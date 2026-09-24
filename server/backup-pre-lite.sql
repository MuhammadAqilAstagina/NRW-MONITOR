-- MySQL dump 10.13  Distrib 8.0.46, for Linux (x86_64)
--
-- Host: localhost    Database: nrw_monitor
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `_prisma_migrations`
--

DROP TABLE IF EXISTS `_prisma_migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `_prisma_migrations` (
  `id` varchar(36) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `rolled_back_at` datetime(3) DEFAULT NULL,
  `started_at` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `applied_steps_count` int unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `_prisma_migrations`
--

LOCK TABLES `_prisma_migrations` WRITE;
/*!40000 ALTER TABLE `_prisma_migrations` DISABLE KEYS */;
INSERT INTO `_prisma_migrations` VALUES ('0ee00457-e7ce-40e0-a35e-71f6cfbc0742','1387a0f28a166c7e3236be535847e8a6a89f24e3e64d4065a73699dbc60d6047','2026-09-10 03:08:50.849','20260824033252_init',NULL,NULL,'2026-09-10 03:08:50.579',1),('6c9d7c37-f247-483e-83f2-da2d9f049928','5e517fb43ece9912ca6911bf24e30543cc38d0719cda08a55101c4d597252cfd','2026-09-10 03:08:51.500','20260902030422_add_telemetry_index',NULL,NULL,'2026-09-10 03:08:51.276',1),('7e172244-412a-4ecb-9bfc-bc38a9bad02a','c7baec2ddab3026b9ebec0c6303edde65f3638155da509359d8b8844761be6ad','2026-09-10 03:30:57.030','20260910033055_init',NULL,NULL,'2026-09-10 03:30:55.503',1),('84254fde-7f00-4184-bbe6-6a2f31570fb4','b330485ac1aff132e354915ade0a377c2da6ced79194abb5c6da141d25d83eb3','2026-09-10 03:08:51.135','20260827100000_add_edge_direction',NULL,NULL,'2026-09-10 03:08:51.123',1),('a158c8dd-4a61-4fb2-937c-8af4d76e1e3f','5ed2bf6f6561232e4a0c005158cc9f8f867eb94d0598883293abe56a7666296e','2026-09-10 03:08:50.984','20260824072522_add_zone_description_flowmeter',NULL,NULL,'2026-09-10 03:08:50.857',1),('a2347a31-6651-425d-aa3b-09cc84300e28','d7c5333f121391caa7385d1db15bb0f161cdd8a51403cd2aaea10dc845b63009','2026-09-10 03:08:51.268','20260902000000_add_telemetry',NULL,NULL,'2026-09-10 03:08:51.142',1),('cc57e04e-5dfc-4558-8b06-afaa31496857','14ac1330814c6f945894778a81fd8cf903fd161b8ab642581a8526572342fc82','2026-09-10 03:08:51.075','20260826044644_add_scadacode',NULL,NULL,'2026-09-10 03:08:51.056',1),('ce0dada8-6455-4028-a6d4-0ce6cbb1443f','a491b61e417d74ee0c96844cf14a28d74eb3feb3fe6549af6e4bed47b710b096','2026-09-10 03:08:51.049','20260824080841_add_annotation',NULL,NULL,'2026-09-10 03:08:50.991',1),('d6ec4d28-d344-4987-9fd2-214e296e0b56','d19d09c49f3e453e4d619820507ec8c2d25a9e003a239bc3c0925d8136fea2c3','2026-09-10 03:08:51.115','20260826120000_redesign_v2',NULL,NULL,'2026-09-10 03:08:51.085',1);
/*!40000 ALTER TABLE `_prisma_migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `annotations`
--

DROP TABLE IF EXISTS `annotations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `annotations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `zoneId` int DEFAULT NULL,
  `posX` double NOT NULL,
  `posY` double NOT NULL,
  `width` double NOT NULL,
  `height` double NOT NULL,
  `color` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFE082',
  `label` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `annotations_zoneId_fkey` (`zoneId`),
  CONSTRAINT `annotations_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `zones` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `annotations`
--

LOCK TABLES `annotations` WRITE;
/*!40000 ALTER TABLE `annotations` DISABLE KEYS */;
/*!40000 ALTER TABLE `annotations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `api_tokens`
--

DROP TABLE IF EXISTS `api_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `api_tokens` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenHash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenPrefix` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `scopes` json NOT NULL,
  `allowedZones` json NOT NULL,
  `rateLimit` int NOT NULL DEFAULT '1000',
  `expiresAt` datetime(3) DEFAULT NULL,
  `lastUsedAt` datetime(3) DEFAULT NULL,
  `usageCount` int NOT NULL DEFAULT '0',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `revokedAt` datetime(3) DEFAULT NULL,
  `revokedBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `revokedReason` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `api_tokens_tokenHash_key` (`tokenHash`),
  UNIQUE KEY `api_tokens_tokenPrefix_key` (`tokenPrefix`),
  KEY `api_tokens_tokenPrefix_idx` (`tokenPrefix`),
  KEY `api_tokens_isActive_expiresAt_idx` (`isActive`,`expiresAt`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_tokens`
--

LOCK TABLES `api_tokens` WRITE;
/*!40000 ALTER TABLE `api_tokens` DISABLE KEYS */;
INSERT INTO `api_tokens` VALUES (1,'Simulator-Zone1','$2b$10$Jo9KgcauZWFa33KmwGGMJeuLqzHWcbOmvlAViq5lySEeFOjkGbIqa','sk_simulatorzone1_','[\"telemetry:ingest\"]','[1]',1000,NULL,NULL,0,1,NULL,NULL,NULL,'2026-09-10 03:31:34.413','2026-09-10 03:31:34.413'),(2,'Simulator-Zone2','$2b$10$f080WtGppCnHv11HA00PueyTAjbDfM4kJNndf3Qtvm9MoX7ek/kry','sk_simulatorzone2_','[\"telemetry:ingest\"]','[2]',1000,NULL,NULL,0,1,NULL,NULL,NULL,'2026-09-10 03:31:34.482','2026-09-10 03:31:34.482'),(3,'SCADA-Gateway','$2b$10$O7cwWfJkrhee5kbH6RMRwuFnm0FpvPPurVnzuleHC3XBWUekzP56W','sk_scadagateway_','[\"telemetry:ingest\", \"telemetry:read\", \"nodes:read\", \"config:write\"]','[]',1000,NULL,NULL,0,1,NULL,NULL,NULL,'2026-09-10 03:31:34.552','2026-09-10 03:31:34.552'),(4,'Mobile-App','$2b$10$VRJHJvpTNxgaz8j2tL22De6XDVlM09lkLbu17MYs2yUt.FsAYaZ6m','sk_mobileapp_','[\"telemetry:read\", \"nodes:read\", \"readings:read\", \"audit:read\"]','[]',1000,NULL,NULL,0,1,NULL,NULL,NULL,'2026-09-10 03:31:34.620','2026-09-10 03:31:34.620'),(5,'Dashboard-ReadOnly','$2b$10$13HoRKb3NeErz9DmVX3yNOaEXISxE7vk5ttwqeLvlm4Mzz8Cxlr72','sk_dashboardreadonl_','[\"telemetry:read\", \"nodes:read\", \"readings:read\"]','[]',1000,NULL,NULL,0,1,NULL,NULL,NULL,'2026-09-10 03:31:34.685','2026-09-10 03:31:34.685');
/*!40000 ALTER TABLE `api_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `entityType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `entityId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `action` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `oldData` json DEFAULT NULL,
  `newData` json DEFAULT NULL,
  `changedFields` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '[]',
  `actorId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `actorType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'USER',
  `ipAddress` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `userAgent` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `correlationId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `audit_logs_entityType_entityId_idx` (`entityType`,`entityId`),
  KEY `audit_logs_actorId_createdAt_idx` (`actorId`,`createdAt`),
  KEY `audit_logs_createdAt_idx` (`createdAt`)
) ENGINE=InnoDB AUTO_INCREMENT=227 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,'SYSTEM','SEED','INIT',NULL,'{\"nodes\": 27, \"zones\": 2, \"tokens\": 5, \"sensors\": 23}','[]','SYSTEM','SYSTEM',NULL,NULL,NULL,'2026-09-09 20:31:35.646000'),(2,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:33:59.484000'),(3,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:34:00.518000'),(4,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:34:20.782000'),(5,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:34:21.767000'),(6,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:39:31.577000'),(7,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:45:26.133000'),(8,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:45:27.354000'),(9,'Node','1','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:50:26.327000'),(10,'Node','1','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 20:50:31.203000'),(11,'Node','2','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:07:27.470000'),(12,'Node','2','UNLOCK','{\"is_locked\": true}','{\"is_locked\": false}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:09:09.136000'),(13,'Node','1','UNLOCK','{\"is_locked\": true}','{\"is_locked\": false}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:10:51.006000'),(14,'Node','1','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:20:56.874000'),(15,'Node','14','POSITION_UPDATE','{\"posX\": 1570, \"posY\": 0}','{\"posX\": 2106, \"posY\": -116}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:21:16.868000'),(16,'Node','14','POSITION_UPDATE','{\"posX\": 2106, \"posY\": -116}','{\"posX\": 1542, \"posY\": 6}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:21:18.806000'),(17,'Node','1','UNLOCK','{\"is_locked\": true}','{\"is_locked\": false}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:32:14.948000'),(18,'Node','1','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:32:45.305000'),(19,'Node','1','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:32:48.129000'),(20,'Node','1','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:32:50.552000'),(21,'Node','2','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:32:57.207000'),(22,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:50:55.545000'),(23,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:50:56.724000'),(24,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:50:57.777000'),(25,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:50:58.874000'),(26,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:50:59.730000'),(27,'Node','17','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 21:53:29.476000'),(28,'Node','1','UNLOCK','{\"is_locked\": true}','{\"is_locked\": false}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:10:29.326000'),(29,'Node','2','UNLOCK','{\"is_locked\": true}','{\"is_locked\": false}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:10:29.955000'),(30,'Node','26','SOFT_DELETE','{\"name\": \"Sumber Zona 2\", \"nodeId\": \"SRC-ZONA2\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:15:31.231000'),(31,'Node','27','SOFT_DELETE','{\"name\": \"Reservoir Zona 2\", \"nodeId\": \"RES-ZONA2\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:15:35.543000'),(32,'Node','42','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 124, \"posY\": 344}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:27.512000'),(33,'Node','41','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 660, \"posY\": 32}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:28.146000'),(34,'Node','40','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 644, \"posY\": 416}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:28.712000'),(35,'Node','39','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 780, \"posY\": 222}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:29.327000'),(36,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 40}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:30.665000'),(37,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 40}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:31.870000'),(38,'Node','42','POSITION_UPDATE','{\"posX\": 5080, \"posY\": 0}','{\"posX\": 362, \"posY\": 342}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:35.013000'),(39,'Node','41','POSITION_UPDATE','{\"posX\": 4820, \"posY\": 0}','{\"posX\": 320, \"posY\": 116}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:35.494000'),(40,'Node','40','POSITION_UPDATE','{\"posX\": 4560, \"posY\": 0}','{\"posX\": 488, \"posY\": -26}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:36.865000'),(41,'Node','39','POSITION_UPDATE','{\"posX\": 4300, \"posY\": 0}','{\"posX\": 84, \"posY\": 418}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:37.471000'),(42,'Node','38','POSITION_UPDATE','{\"posX\": 4040, \"posY\": 0}','{\"posX\": 506, \"posY\": -120}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:38.030000'),(43,'Node','36','POSITION_UPDATE','{\"posX\": 3520, \"posY\": 0}','{\"posX\": -202, \"posY\": 134}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:38.679000'),(44,'Node','37','POSITION_UPDATE','{\"posX\": 3780, \"posY\": 0}','{\"posX\": -368, \"posY\": -48}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:40.527000'),(45,'Node','35','POSITION_UPDATE','{\"posX\": 3260, \"posY\": 0}','{\"posX\": -112, \"posY\": -220}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:42.110000'),(46,'Node','34','POSITION_UPDATE','{\"posX\": 3000, \"posY\": 0}','{\"posX\": 100, \"posY\": 264}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:42.790000'),(47,'Node','33','POSITION_UPDATE','{\"posX\": 2740, \"posY\": 0}','{\"posX\": 272, \"posY\": -200}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:43.318000'),(48,'Node','32','POSITION_UPDATE','{\"posX\": 2480, \"posY\": 0}','{\"posX\": 84, \"posY\": -230}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:44.062000'),(49,'Node','31','POSITION_UPDATE','{\"posX\": 2220, \"posY\": 0}','{\"posX\": -62, \"posY\": 194}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:44.710000'),(50,'Node','30','POSITION_UPDATE','{\"posX\": 1960, \"posY\": 0}','{\"posX\": -830, \"posY\": 360}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:45.367000'),(51,'Node','29','POSITION_UPDATE','{\"posX\": 1700, \"posY\": 0}','{\"posX\": -822, \"posY\": 184}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:46.040000'),(52,'Node','28','POSITION_UPDATE','{\"posX\": 1440, \"posY\": 0}','{\"posX\": 798, \"posY\": 238}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:46.855000'),(53,'Node','28','POSITION_UPDATE','{\"posX\": 798, \"posY\": 238}','{\"posX\": 632, \"posY\": 124}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:57:48.241000'),(54,'Node','42','POSITION_UPDATE','{\"posX\": 362, \"posY\": 342}','{\"posX\": 358, \"posY\": 204}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:15.728000'),(55,'Node','42','SOFT_DELETE','{\"name\": \"Valve Control Timur\", \"nodeId\": \"NODESS-005\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:38.793000'),(56,'Node','35','POSITION_UPDATE','{\"posX\": -112, \"posY\": -220}','{\"posX\": -328, \"posY\": -248}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:46.993000'),(57,'Node','35','SOFT_DELETE','{\"name\": \"Booster Pump Station\", \"nodeId\": \"NODES-003\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:48.478000'),(58,'Node','32','SOFT_DELETE','{\"name\": \"Valve Control Timur\", \"nodeId\": \"NODE-005\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:53.130000'),(59,'Node','33','SOFT_DELETE','{\"name\": \"Intake Cikalong\", \"nodeId\": \"NODES-001\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:55.126000'),(60,'Node','2','POSITION_UPDATE','{\"posX\": 660, \"posY\": 0}','{\"posX\": 198, \"posY\": -130}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:58:59.467000'),(61,'Node','28','POSITION_UPDATE','{\"posX\": 632, \"posY\": 124}','{\"posX\": 124, \"posY\": -34}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:01.362000'),(62,'Node','38','POSITION_UPDATE','{\"posX\": 506, \"posY\": -120}','{\"posX\": 140, \"posY\": -294}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:03.482000'),(63,'Node','28','POSITION_UPDATE','{\"posX\": 124, \"posY\": -34}','{\"posX\": -56, \"posY\": -152}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:04.313000'),(64,'Node','2','POSITION_UPDATE','{\"posX\": 198, \"posY\": -130}','{\"posX\": 584, \"posY\": -102}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:06.139000'),(65,'Node','40','POSITION_UPDATE','{\"posX\": 488, \"posY\": -26}','{\"posX\": 32, \"posY\": -122}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:06.897000'),(66,'Node','41','POSITION_UPDATE','{\"posX\": 320, \"posY\": 116}','{\"posX\": 22, \"posY\": -4}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:07.824000'),(67,'Node','1','POSITION_UPDATE','{\"posX\": 400, \"posY\": 180}','{\"posX\": 374, \"posY\": 178}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:09.721000'),(68,'Node','31','POSITION_UPDATE','{\"posX\": -62, \"posY\": 194}','{\"posX\": -28, \"posY\": 0}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:10.329000'),(69,'Node','36','POSITION_UPDATE','{\"posX\": -202, \"posY\": 134}','{\"posX\": -252, \"posY\": -16}','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:10.946000'),(70,'Node','38','SOFT_DELETE','{\"name\": \"Intake Cikalong\", \"nodeId\": \"NODESS-001\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:13.193000'),(71,'Node','40','SOFT_DELETE','{\"name\": \"Booster Pump Station\", \"nodeId\": \"NODESS-003\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:17.568000'),(72,'Node','28','SOFT_DELETE','{\"name\": \"Intake Cikalong\", \"nodeId\": \"NODE-001\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:19.271000'),(73,'Node','41','SOFT_DELETE','{\"name\": \"Junction Meter Utama\", \"nodeId\": \"NODESS-004\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:20.599000'),(74,'Node','31','SOFT_DELETE','{\"name\": \"Junction Meter Utama\", \"nodeId\": \"NODE-004\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:23.272000'),(75,'Node','36','SOFT_DELETE','{\"name\": \"Junction Meter Utama\", \"nodeId\": \"NODES-004\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:25.199000'),(76,'Node','37','SOFT_DELETE','{\"name\": \"Valve Control Timur\", \"nodeId\": \"NODES-005\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:28.022000'),(77,'Node','29','SOFT_DELETE','{\"name\": \"Distribution Reservoir A\", \"nodeId\": \"NODE-002\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:30.664000'),(78,'Node','30','SOFT_DELETE','{\"name\": \"Booster Pump Station\", \"nodeId\": \"NODE-003\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:34.719000'),(79,'Node','34','SOFT_DELETE','{\"name\": \"Distribution Reservoir A\", \"nodeId\": \"NODES-002\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-09 23:59:37.487000'),(80,'Node','39','SOFT_DELETE','{\"name\": \"Distribution Reservoir A\", \"nodeId\": \"NODESS-002\"}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:00:14.533000'),(81,'Node','18','POSITION_UPDATE','{\"posX\": 1980, \"posY\": 720}','{\"posX\": 2000, \"posY\": 718}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:11:18.781000'),(82,'Node','22','POSITION_UPDATE','{\"posX\": 2040, \"posY\": 180}','{\"posX\": 2030, \"posY\": 106}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:11:22.099000'),(83,'Node','6','POSITION_UPDATE','{\"posX\": 900, \"posY\": 540}','{\"posX\": 942, \"posY\": 394}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:11:27.345000'),(84,'Node','6','POSITION_UPDATE','{\"posX\": 942, \"posY\": 394}','{\"posX\": 992, \"posY\": 344}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:11:32.411000'),(85,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 25}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:11:35.841000'),(86,'Node','1','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 00:27:11.992000'),(87,'Node','15','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:42.698000'),(88,'Node','2','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:47.474000'),(89,'Node','3','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:49.552000'),(90,'Node','4','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:50.112000'),(91,'Node','5','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:50.648000'),(92,'Node','6','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-10 18:30:51.116000'),(93,'Node','16','UPDATE','{\"name\": \"DMA Cluster The Summit\", \"nodeId\": \"DMA-CLUSTER-SUMMIT\"}','{\"sr\": 332, \"name\": \"DMA Cluster The Summit\", \"nodeId\": \"DMA-CLUSTER-SUMMIT\", \"typeId\": 8, \"zoneId\": 1, \"dataMode\": \"HYBRID\", \"flowMeter\": 4, \"scadaCode\": \"SCADA-028\", \"meterTypeId\": 1, \"meterTypeValue\": 3}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:53:33.556000'),(94,'Node','16','UPDATE','{\"name\": \"DMA Cluster The Summit\", \"nodeId\": \"DMA-CLUSTER-SUMMIT\"}','{\"sr\": 332, \"name\": \"DMA Cluster The Summit\", \"nodeId\": \"DMA-CLUSTER-SUMMIT\", \"typeId\": 8, \"zoneId\": 1, \"dataMode\": \"HYBRID\", \"flowMeter\": 5.01, \"scadaCode\": \"SCADA-028\", \"meterTypeId\": 1, \"meterTypeValue\": 3}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:53:47.422000'),(95,'Node','7','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:59:01.587000'),(96,'Node','7','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:59:11.395000'),(97,'Node','7','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:59:14.044000'),(98,'Node','8','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:59:16.181000'),(99,'Node','8','LOCK','{\"is_locked\": true}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 02:59:18.732000'),(100,'Node','25','REFRESH','{\"pumpStatus\": \"OFFLINE\"}','{\"pumpStatus\": \"ON\"}','[]','1','USER',NULL,NULL,NULL,'2026-09-11 03:00:46.936000'),(101,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:01.464000'),(102,'Node','84','POSITION_UPDATE','{\"posX\": 5200, \"posY\": 0}','{\"posX\": 11.5093780154415, \"posY\": -150.9007339802328}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:06.637000'),(103,'Node','83','POSITION_UPDATE','{\"posX\": 4940, \"posY\": 0}','{\"posX\": -173.9194900111158, \"posY\": -117.6514197134019}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:08.537000'),(104,'Node','82','POSITION_UPDATE','{\"posX\": 4680, \"posY\": 0}','{\"posX\": -126.6031581698564, \"posY\": 12.78819779493498}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:10.717000'),(105,'Node','82','POSITION_UPDATE','{\"posX\": -126.6031581698564, \"posY\": 12.78819779493498}','{\"posX\": -208.4476240574403, \"posY\": 11.50937801544148}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:13.027000'),(106,'Node','81','POSITION_UPDATE','{\"posX\": 4420, \"posY\": 0}','{\"posX\": 388.7612129660236, \"posY\": -246.8122174422452}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:15.231000'),(107,'Node','80','POSITION_UPDATE','{\"posX\": 4160, \"posY\": 0}','{\"posX\": 113.8149603749214, \"posY\": -272.3886130321152}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:16.989000'),(108,'Node','79','POSITION_UPDATE','{\"posX\": 3900, \"posY\": 0}','{\"posX\": -214.8417229549078, \"posY\": -416.8952481148805}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:20.190000'),(109,'Node','78','POSITION_UPDATE','{\"posX\": 3640, \"posY\": 0}','{\"posX\": 43.47987250277895, \"posY\": 140.6701757442848}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:21.788000'),(110,'Node','77','POSITION_UPDATE','{\"posX\": 3380, \"posY\": 0}','{\"posX\": 179.0347691290898, \"posY\": -52.43161095923345}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:22.838000'),(111,'Node','76','POSITION_UPDATE','{\"posX\": 3120, \"posY\": 0}','{\"posX\": -208.4476240574403, \"posY\": 117.6514197134019}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:23.798000'),(112,'Node','75','POSITION_UPDATE','{\"posX\": 2860, \"posY\": 0}','{\"posX\": -159.8524724366873, \"posY\": -237.8604789857907}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:26.097000'),(113,'Node','74','POSITION_UPDATE','{\"posX\": 2600, \"posY\": 0}','{\"posX\": -15.34583735392198, \"posY\": 23.01875603088297}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:34:36.726000'),(114,'Node','80','POSITION_UPDATE','{\"posX\": 113.8149603749214, \"posY\": -272.3886130321152}','{\"posX\": 105.8149603749214, \"posY\": -258.3886130321152}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:41:19.384000'),(115,'Node','81','POSITION_UPDATE','{\"posX\": 388.7612129660236, \"posY\": -246.8122174422452}','{\"posX\": 394.7612129660236, \"posY\": -260.8122174422452}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:41:49.236000'),(116,'Node','77','POSITION_UPDATE','{\"posX\": 179.0347691290898, \"posY\": -52.43161095923345}','{\"posX\": 267.0347691290898, \"posY\": -460.4316109592335}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:00.749000'),(117,'Node','74','POSITION_UPDATE','{\"posX\": -15.34583735392198, \"posY\": 23.01875603088297}','{\"posX\": 276.654162646078, \"posY\": 211.018756030883}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:02.955000'),(118,'Node','64','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 8, \"posY\": 0}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:04.421000'),(119,'Node','77','POSITION_UPDATE','{\"posX\": 267.0347691290898, \"posY\": -460.4316109592335}','{\"posX\": 111.0347691290898, \"posY\": -420.4316109592335}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:11.248000'),(120,'Node','77','POSITION_UPDATE','{\"posX\": 111.0347691290898, \"posY\": -420.4316109592335}','{\"posX\": 99.0347691290898, \"posY\": -418.4316109592335}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:12.857000'),(121,'Node','75','POSITION_UPDATE','{\"posX\": -159.8524724366873, \"posY\": -237.8604789857907}','{\"posX\": -177.8524724366873, \"posY\": -261.8604789857907}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:19.811000'),(122,'Node','80','POSITION_UPDATE','{\"posX\": 105.8149603749214, \"posY\": -258.3886130321152}','{\"posX\": 103.8149603749214, \"posY\": -256.3886130321152}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:23.736000'),(123,'Node','81','POSITION_UPDATE','{\"posX\": 394.7612129660236, \"posY\": -260.8122174422452}','{\"posX\": 96.7612129660236, \"posY\": -560.8122174422452}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:42:31.567000'),(124,'Node','71','UPDATE','{\"name\": \"DMA-MUARA-SARI\", \"nodeId\": \"DMA-MUARA-SARI\"}','{\"sr\": null, \"name\": \"DMA-MUARA-SARI\", \"nodeId\": \"DMA-MUARA-SARI\", \"typeId\": 3, \"zoneId\": 1, \"dataMode\": \"AUTO\", \"flowMeter\": null, \"scadaCode\": null, \"meterTypeId\": null, \"meterTypeValue\": null}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:43:00.594000'),(125,'Node','64','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:51:12.037000'),(126,'Edge','29','CREATE','null','{\"toNodeId\": 64, \"fromNodeId\": 83}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:55:07.487000'),(127,'Edge','29','SOFT_DELETE','{\"toNodeId\": 64, \"fromNodeId\": 83}','null','[]','1','USER',NULL,NULL,NULL,'2026-09-14 01:55:14.853000'),(128,'Node','84','POSITION_UPDATE','{\"posX\": 11.5093780154415, \"posY\": -150.9007339802328}','{\"posX\": 455.5093780154415, \"posY\": -258.9007339802328}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:05:11.157000'),(129,'Edge','BULK','BULK_CREATE','null','{\"count\": 52}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:09.150000'),(130,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:15.076000'),(131,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:18.201000'),(132,'Node','105','POSITION_UPDATE','{\"posX\": 3980, \"posY\": 540}','{\"posX\": 1.264436931313639, \"posY\": -113.7993238182274}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:22.831000'),(133,'Node','104','POSITION_UPDATE','{\"posX\": 3720, \"posY\": 540}','{\"posX\": -338.869097592055, \"posY\": -60.69297270305462}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:23.990000'),(134,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:26.776000'),(135,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:35.167000'),(136,'Node','105','POSITION_UPDATE','{\"posX\": 3980, \"posY\": 540}','{\"posX\": -33.5, \"posY\": 84.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:44.513000'),(137,'Node','104','POSITION_UPDATE','{\"posX\": 3720, \"posY\": 540}','{\"posX\": -46, \"posY\": -70.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:45.607000'),(138,'Node','103','POSITION_UPDATE','{\"posX\": 3460, \"posY\": 540}','{\"posX\": 183, \"posY\": 52}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:47.221000'),(139,'Node','102','POSITION_UPDATE','{\"posX\": 3200, \"posY\": 540}','{\"posX\": 120.5, \"posY\": -71.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:48.181000'),(140,'Node','101','POSITION_UPDATE','{\"posX\": 2940, \"posY\": 540}','{\"posX\": 1, \"posY\": 184.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:49.340000'),(141,'Node','100','POSITION_UPDATE','{\"posX\": 2680, \"posY\": 540}','{\"posX\": 234, \"posY\": 50.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:37:51.183000'),(142,'Node','99','POSITION_UPDATE','{\"posX\": 2420, \"posY\": 540}','{\"posX\": -198.6889908809374, \"posY\": 2.838414155441962}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:38:31.096000'),(143,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:50:48.302000'),(144,'Node','95','POSITION_UPDATE','{\"posX\": 840, \"posY\": 640}','{\"posX\": 1028, \"posY\": 504}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:50:49.488000'),(145,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:50:51.223000'),(146,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:50:53.115000'),(147,'Edge','77','UPDATE','null','{\"label\": \"IRS ΓåÆ DMA\", \"capacity\": null, \"direction\": \"two_way\"}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:51:07.175000'),(148,'Node','126','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": -73.5, \"posY\": -64.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:59:02.183000'),(149,'Node','125','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": -43, \"posY\": 122}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:59:03.132000'),(150,'Node','124','POSITION_UPDATE','{\"posX\": 0, \"posY\": 0}','{\"posX\": 52.5, \"posY\": 24}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 02:59:04.415000'),(151,'Edge','BULK','BULK_CREATE','null','{\"count\": 52}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:20.740000'),(152,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:42.922000'),(153,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:44.894000'),(154,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:46.457000'),(155,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:47.560000'),(156,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:48.564000'),(157,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:49.305000'),(158,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:50.374000'),(159,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:51.816000'),(160,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:52.542000'),(161,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:53.310000'),(162,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:38:54.231000'),(163,'Node','168','POSITION_UPDATE','{\"posX\": 3980, \"posY\": 540}','{\"posX\": -16, \"posY\": -67}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:39:18.864000'),(164,'Node','168','POSITION_UPDATE','{\"posX\": -16, \"posY\": -67}','{\"posX\": -49.5, \"posY\": -103.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:39:20.070000'),(165,'Node','167','POSITION_UPDATE','{\"posX\": 3720, \"posY\": 540}','{\"posX\": -115, \"posY\": 101.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:39:21.992000'),(166,'Node','166','POSITION_UPDATE','{\"posX\": 3460, \"posY\": 540}','{\"posX\": -155.5, \"posY\": -10}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:39:23.072000'),(167,'Node','165','POSITION_UPDATE','{\"posX\": 3200, \"posY\": 540}','{\"posX\": 143.5, \"posY\": -107.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:39:25.232000'),(168,'Edge','BULK','BULK_CREATE','null','{\"count\": 52}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:49:41.699000'),(169,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:49:49.837000'),(170,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:49:54.311000'),(171,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:49:56.353000'),(172,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:49:59.090000'),(173,'Node','189','POSITION_UPDATE','{\"posX\": 3980, \"posY\": 540}','{\"posX\": -5, \"posY\": -94}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:18.547000'),(174,'Node','188','POSITION_UPDATE','{\"posX\": 3720, \"posY\": 540}','{\"posX\": -97, \"posY\": 103}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:21.912000'),(175,'Node','187','POSITION_UPDATE','{\"posX\": 3460, \"posY\": 540}','{\"posX\": 198.5, \"posY\": -101}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:23.350000'),(176,'Node','187','POSITION_UPDATE','{\"posX\": 198.5, \"posY\": -101}','{\"posX\": 233, \"posY\": -100.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:24.610000'),(177,'Node','186','POSITION_UPDATE','{\"posX\": 3200, \"posY\": 540}','{\"posX\": -129, \"posY\": -163.5}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:28.283000'),(178,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:30.574000'),(179,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:33.934000'),(180,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:46.810000'),(181,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:53.883000'),(182,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:57.433000'),(183,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:50:58.734000'),(184,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:06.702000'),(185,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:08.202000'),(186,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:11.126000'),(187,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:14.976000'),(188,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:20.403000'),(189,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:34.786000'),(190,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:51:50.442000'),(191,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:52:14.743000'),(192,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:52:18.211000'),(193,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:52:27.296000'),(194,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:52:35.293000'),(195,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:54:55.366000'),(196,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:54:59.112000'),(197,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:57:41.661000'),(198,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:57:44.876000'),(199,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 03:57:51.554000'),(200,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:00:51.263000'),(201,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:00:52.388000'),(202,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:02:47.231000'),(203,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:09:33.260000'),(204,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:09:35.020000'),(205,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:11:53.894000'),(206,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:13:44.667000'),(207,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:13:46.598000'),(208,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:13:51.339000'),(209,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:26.301000'),(210,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:39.343000'),(211,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:48.648000'),(212,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:51.242000'),(213,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:53.179000'),(214,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:14:54.583000'),(215,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:24:02.727000'),(216,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:24:04.889000'),(217,'Node','169','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:24:12.366000'),(218,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:24:18.484000'),(219,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:27:30.888000'),(220,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 04:27:32.331000'),(221,'Node','171','LOCK','{\"is_locked\": false}','{\"is_locked\": true}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:35:21.553000'),(222,'Edge','BULK','BULK_CREATE','null','{\"count\": 52}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:56:06.418000'),(223,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:57:06.915000'),(224,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:57:15.430000'),(225,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:57:17.682000'),(226,'Node','BATCH','POSITION_UPDATE','null','{\"count\": 21}','[]','1','USER',NULL,NULL,NULL,'2026-09-14 06:57:18.714000');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `dma_configs`
--

DROP TABLE IF EXISTS `dma_configs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `dma_configs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `zoneId` int NOT NULL,
  `targetNRW` double NOT NULL DEFAULT '25',
  `minPressure` double NOT NULL DEFAULT '1',
  `maxPressure` double NOT NULL DEFAULT '6',
  `operatingHoursStart` int NOT NULL DEFAULT '6',
  `operatingHoursEnd` int NOT NULL DEFAULT '22',
  `alertFlowMin` double DEFAULT NULL,
  `alertFlowMax` double DEFAULT NULL,
  `alertPressureMin` double DEFAULT NULL,
  `alertPressureMax` double DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `dma_configs_zoneId_key` (`zoneId`),
  CONSTRAINT `dma_configs_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `zones` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `dma_configs`
--

LOCK TABLES `dma_configs` WRITE;
/*!40000 ALTER TABLE `dma_configs` DISABLE KEYS */;
INSERT INTO `dma_configs` VALUES (1,1,22,1.5,5.5,6,22,10,150,1,6),(2,2,22,1.5,5.5,6,22,10,150,1,6);
/*!40000 ALTER TABLE `dma_configs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `edges`
--

DROP TABLE IF EXISTS `edges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `edges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `fromNodeId` int NOT NULL,
  `toNodeId` int NOT NULL,
  `label` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `capacity` double DEFAULT NULL,
  `direction` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'one_way',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deletedAt` datetime(3) DEFAULT NULL,
  `diameter` double DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `length` double DEFAULT NULL,
  `material` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `roughness` double DEFAULT '130',
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `edges_fromNodeId_toNodeId_key` (`fromNodeId`,`toNodeId`),
  KEY `edges_toNodeId_idx` (`toNodeId`),
  CONSTRAINT `edges_fromNodeId_fkey` FOREIGN KEY (`fromNodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `edges_toNodeId_fkey` FOREIGN KEY (`toNodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=238 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `edges`
--

LOCK TABLES `edges` WRITE;
/*!40000 ALTER TABLE `edges` DISABLE KEYS */;
INSERT INTO `edges` VALUES (186,190,192,'SRC ΓåÆ PS',NULL,'one_way','2026-09-14 06:56:05.832',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.832'),(187,190,193,'SRC ΓåÆ RES',NULL,'one_way','2026-09-14 06:56:05.858',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.858'),(188,191,192,'SRC ΓåÆ PS',NULL,'one_way','2026-09-14 06:56:05.872',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.872'),(189,191,193,'SRC ΓåÆ RES',NULL,'one_way','2026-09-14 06:56:05.883',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.883'),(190,192,193,'PS ΓåÆ RES',NULL,'one_way','2026-09-14 06:56:05.894',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.894'),(191,192,194,'PS ΓåÆ IRS',NULL,'one_way','2026-09-14 06:56:05.907',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.907'),(192,192,195,'PS ΓåÆ IRS',NULL,'one_way','2026-09-14 06:56:05.917',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.917'),(193,193,196,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.929',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.929'),(194,193,197,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.941',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.941'),(195,193,198,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.951',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.951'),(196,193,199,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.962',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.962'),(197,193,200,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.975',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.975'),(198,193,201,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.987',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.987'),(199,193,202,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:05.997',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:05.997'),(200,193,203,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.008',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.008'),(201,193,204,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.020',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.020'),(202,193,205,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.037',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.037'),(203,193,206,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.048',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.048'),(204,193,207,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.057',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.057'),(205,193,208,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.067',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.067'),(206,193,209,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.077',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.077'),(207,193,210,'RES ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.089',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.089'),(208,194,196,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.099',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.099'),(209,194,197,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.108',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.108'),(210,194,198,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.119',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.119'),(211,194,199,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.130',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.130'),(212,194,200,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.142',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.142'),(213,194,201,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.155',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.155'),(214,194,202,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.165',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.165'),(215,194,203,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.179',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.179'),(216,194,204,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.191',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.191'),(217,194,205,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.203',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.203'),(218,194,206,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.213',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.213'),(219,194,207,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.225',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.225'),(220,194,208,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.236',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.236'),(221,194,209,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.248',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.248'),(222,194,210,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.259',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.259'),(223,195,196,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.270',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.270'),(224,195,197,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.280',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.280'),(225,195,198,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.290',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.290'),(226,195,199,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.300',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.300'),(227,195,200,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.309',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.309'),(228,195,201,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.318',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.318'),(229,195,202,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.330',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.330'),(230,195,203,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.341',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.341'),(231,195,204,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.353',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.353'),(232,195,205,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.364',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.364'),(233,195,206,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.374',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.374'),(234,195,207,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.383',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.383'),(235,195,208,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.393',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.393'),(236,195,209,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.402',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.402'),(237,195,210,'IRS ΓåÆ DMA',NULL,'one_way','2026-09-14 06:56:06.412',NULL,NULL,1,NULL,NULL,NULL,'2026-09-14 06:56:06.412');
/*!40000 ALTER TABLE `edges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `manual_readings`
--

DROP TABLE IF EXISTS `manual_readings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `manual_readings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nodeId` int NOT NULL,
  `operatorId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `operatorName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `flowRate` double DEFAULT NULL,
  `pressure` double DEFAULT NULL,
  `notes` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `overrideType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FLOW',
  `previousValue` double DEFAULT NULL,
  `newValue` double DEFAULT NULL,
  `reason` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `recordedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `manual_readings_nodeId_recordedAt_idx` (`nodeId`,`recordedAt`),
  CONSTRAINT `manual_readings_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=451 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `manual_readings`
--

LOCK TABLES `manual_readings` WRITE;
/*!40000 ALTER TABLE `manual_readings` DISABLE KEYS */;
/*!40000 ALTER TABLE `manual_readings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `meter_types`
--

DROP TABLE IF EXISTS `meter_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meter_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 0xF09F938A,
  `category` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deletedAt` datetime(3) DEFAULT NULL,
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `meter_types_code_key` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meter_types`
--

LOCK TABLES `meter_types` WRITE;
/*!40000 ALTER TABLE `meter_types` DISABLE KEYS */;
INSERT INTO `meter_types` VALUES (1,'EM','Electromagnetic','????','Distribusi','Meter electromagnetic - pengukuran aliran berbasis medan magnet','2026-09-10 03:31:34.100',NULL,'2026-09-10 03:31:34.100'),(2,'MK','Mekanik','??????','Distribusi','Meter mekanik - pengukuran aliran berbasis putaran turbin','2026-09-10 03:31:34.103',NULL,'2026-09-10 03:31:34.103'),(3,'US','Ultrasonic','????','Interkoneksi','Meter ultrasonic - pengukuran aliran berbasis gelombang ultrasonic','2026-09-10 03:31:34.105',NULL,'2026-09-10 03:31:34.105'),(4,'VS','Vortex','????','Produksi','Meter vortex - pengukuran aliran berbasis vortex shedding','2026-09-10 03:31:34.108',NULL,'2026-09-10 03:31:34.108');
/*!40000 ALTER TABLE `meter_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `node_types`
--

DROP TABLE IF EXISTS `node_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `node_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `color` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#1976D2',
  `category` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `icon` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 0xF09F938A,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `node_types_code_key` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `node_types`
--

LOCK TABLES `node_types` WRITE;
/*!40000 ALTER TABLE `node_types` DISABLE KEYS */;
INSERT INTO `node_types` VALUES (1,'SRC','Sumber (Mata Air/Intake)','#00BCD4','Produksi','Sumber air baku - mata air, intake sungai, atau reservoir','????','2026-09-10 03:31:34.073','2026-09-11 02:52:37.631',NULL),(2,'PS','Pompa (Pump Station)','#E91E63','Produksi','Stasiun pompa untuk distribusi tekanan','??????','2026-09-10 03:31:34.077','2026-09-10 03:31:34.077',NULL),(3,'RS','Ready SCADA','#FFD700','Produksi','Titik pengukuran otomatis via SCADA, real-time monitoring','????','2026-09-10 03:31:34.080','2026-09-10 03:31:34.080',NULL),(4,'RES','Reservoir','#9C27B0','Distribusi','Penampungan air bersih, buffer storage','????','2026-09-10 03:31:34.082','2026-09-10 03:31:34.082',NULL),(5,'DMZ','DMZ Manual','#4CAF50','Distribusi','Distribusi dengan pencatatan manual di lapangan','????','2026-09-10 03:31:34.085','2026-09-10 03:31:34.085',NULL),(6,'IRS','Interkoneksi SCADA','#F44336','Interkoneksi','Titik koneksi antar zona, pengukuran otomatis','????','2026-09-10 03:31:34.088','2026-09-10 03:31:34.088',NULL),(7,'IM','Interkoneksi Manual','#D2B48C','Interkoneksi','Titik koneksi antar zona, pengukuran manual','????','2026-09-10 03:31:34.091','2026-09-10 03:31:34.091',NULL),(8,'DMA','DMA','#FF9800','DMA','District Metered Area - area pengukuran terpisah','????','2026-09-10 03:31:34.094','2026-09-10 03:31:34.094',NULL),(9,'DM','DMA Manual','#F5DEB3','DMA','DMA dengan pencatatan data manual','????','2026-09-10 03:31:34.097','2026-09-10 03:31:34.097',NULL);
/*!40000 ALTER TABLE `node_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nodes`
--

DROP TABLE IF EXISTS `nodes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nodes` (
  `id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `typeId` int NOT NULL,
  `location` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sr` int DEFAULT NULL,
  `flowMeter` double DEFAULT NULL,
  `posX` double DEFAULT '0',
  `posY` double DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `zoneId` int DEFAULT NULL,
  `scadaCode` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `currentFlowRate` double NOT NULL DEFAULT '0',
  `currentPressure` double NOT NULL DEFAULT '0',
  `pumpStatus` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OFF',
  `meterTypeId` int DEFAULT NULL,
  `meterTypeValue` double DEFAULT NULL,
  `nodeId` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `dataMode` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AUTO',
  `deletedAt` datetime(3) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `is_locked` tinyint(1) NOT NULL DEFAULT '0',
  `lastTelemetryAt` datetime(3) DEFAULT NULL,
  `overrideAt` datetime(3) DEFAULT NULL,
  `overrideBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `overrideReason` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `overrideValue` double DEFAULT NULL,
  `thresholdMax` double DEFAULT NULL,
  `thresholdMin` double DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nodes_nodeId_key` (`nodeId`),
  KEY `nodes_meterTypeId_fkey` (`meterTypeId`),
  KEY `nodes_deletedAt_idx` (`deletedAt`),
  KEY `nodes_pumpStatus_idx` (`pumpStatus`),
  KEY `nodes_scadaCode_idx` (`scadaCode`),
  KEY `nodes_is_locked_idx` (`is_locked`),
  KEY `nodes_typeId_idx` (`typeId`),
  KEY `nodes_zoneId_idx` (`zoneId`),
  CONSTRAINT `nodes_meterTypeId_fkey` FOREIGN KEY (`meterTypeId`) REFERENCES `meter_types` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `nodes_typeId_fkey` FOREIGN KEY (`typeId`) REFERENCES `node_types` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `nodes_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `zones` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=211 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nodes`
--

LOCK TABLES `nodes` WRITE;
/*!40000 ALTER TABLE `nodes` DISABLE KEYS */;
INSERT INTO `nodes` VALUES (190,'SRC-MATA-AIR',1,NULL,NULL,NULL,0,1415,'2026-09-14 06:56:01.724','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'SRC-MATA-AIR','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(191,'SRC-INTAKE-CIK',1,NULL,NULL,NULL,0,1255,'2026-09-14 06:56:01.815','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'SRC-INTAKE-CIK','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(192,'PS-IPA-CIK',2,NULL,NULL,NULL,280,1210,'2026-09-14 06:56:01.836','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'PS-IPA-CIK','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(193,'RES-RANCAMAYA',4,NULL,NULL,NULL,560,1415,'2026-09-14 06:56:01.855','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'RES-RANCAMAYA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(194,'DIST-CIAWI',6,NULL,NULL,NULL,560,1210,'2026-09-14 06:56:01.876','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DIST-CIAWI','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(195,'DIST-DEKENG',6,NULL,NULL,NULL,560,1050,'2026-09-14 06:56:01.889','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DIST-DEKENG','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(196,'DMA-GG-PEPAYA',8,NULL,NULL,NULL,840,0,'2026-09-14 06:56:01.906','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-GG-PEPAYA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(197,'DMA-MUARA-SARI',8,NULL,NULL,NULL,840,160,'2026-09-14 06:56:01.922','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-MUARA-SARI','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(198,'DMA-SINDANG-RASA',8,NULL,NULL,NULL,840,320,'2026-09-14 06:56:01.938','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-SINDANG-RASA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(199,'DMA-BOGOR-BALCONY',8,NULL,NULL,NULL,840,480,'2026-09-14 06:56:01.955','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-BOGOR-BALCONY','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(200,'DMA-BHAKTI-TARUNA',8,NULL,NULL,NULL,840,640,'2026-09-14 06:56:01.968','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-BHAKTI-TARUNA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(201,'DMA-SKIP-INTAN',8,NULL,NULL,NULL,840,800,'2026-09-14 06:56:01.982','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-SKIP-INTAN','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(202,'DMA-RIVELLA',8,NULL,NULL,NULL,840,960,'2026-09-14 06:56:01.994','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-RIVELLA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(203,'DMA-BALCONY-GRANDE',8,NULL,NULL,NULL,840,1245,'2026-09-14 06:56:02.008','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-BALCONY-GRANDE','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(204,'DMA-INTAN-PAKUAN',8,NULL,NULL,NULL,840,1495,'2026-09-14 06:56:02.029','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-INTAN-PAKUAN','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(205,'DMA-CLUSTER-SUMMIT',8,NULL,NULL,NULL,840,1655,'2026-09-14 06:56:02.049','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-CLUSTER-SUMMIT','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(206,'DMA-UNITEX',8,NULL,NULL,NULL,840,1815,'2026-09-14 06:56:02.071','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-UNITEX','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(207,'DMA-KAMPUNG-RANCAMAYA',8,NULL,NULL,NULL,840,1975,'2026-09-14 06:56:02.099','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-KAMPUNG-RANCAMAYA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(208,'DMA-BALAI-DESA',8,NULL,NULL,NULL,840,2135,'2026-09-14 06:56:02.128','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-BALAI-DESA','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(209,'DMA-BBR',8,NULL,NULL,NULL,840,2295,'2026-09-14 06:56:02.220','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-BBR','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(210,'DMA-PAKUAN-HILLS',8,NULL,NULL,NULL,840,2455,'2026-09-14 06:56:02.236','2026-09-14 06:57:18.662',NULL,1,NULL,0,0,'OFF',NULL,NULL,'DMA-PAKUAN-HILLS','AUTO',NULL,1,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `nodes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `nrw_calculations`
--

DROP TABLE IF EXISTS `nrw_calculations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `nrw_calculations` (
  `id` int NOT NULL AUTO_INCREMENT,
  `zoneId` int NOT NULL,
  `periodStart` date NOT NULL,
  `periodEnd` date NOT NULL,
  `totalProduksi` double NOT NULL,
  `totalDistribusi` double NOT NULL,
  `totalBilled` double NOT NULL,
  `totalPemakaian` double NOT NULL,
  `totalNRW` double NOT NULL,
  `totalNRWPercent` double NOT NULL,
  `physicalLoss` double DEFAULT NULL,
  `commercialLoss` double DEFAULT NULL,
  `totalSR` double DEFAULT NULL,
  `pemakaianPerSR` double DEFAULT NULL,
  `rasioVsTarget` double DEFAULT NULL,
  `calculationMethod` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'STANDARD',
  `computedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `computedBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SYSTEM',
  `notes` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nrw_calculations_zoneId_periodStart_periodEnd_key` (`zoneId`,`periodStart`,`periodEnd`),
  KEY `nrw_calculations_zoneId_periodStart_idx` (`zoneId`,`periodStart`),
  CONSTRAINT `nrw_calculations_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `zones` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nrw_calculations`
--

LOCK TABLES `nrw_calculations` WRITE;
/*!40000 ALTER TABLE `nrw_calculations` DISABLE KEYS */;
INSERT INTO `nrw_calculations` VALUES (1,1,'2026-08-31','2026-09-29',0,0,0,0,0,0,0,0,0,0,0,'STANDARD','2026-09-14 04:45:56.215','1',NULL);
/*!40000 ALTER TABLE `nrw_calculations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `readings`
--

DROP TABLE IF EXISTS `readings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `readings` (
  `id` int NOT NULL AUTO_INCREMENT,
  `nodeId` int NOT NULL,
  `produksi` double NOT NULL DEFAULT '0',
  `distribusi` double NOT NULL DEFAULT '0',
  `billed` double NOT NULL DEFAULT '0',
  `debitAir` double DEFAULT NULL,
  `pemakaian` double DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `notes` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nrw` double DEFAULT NULL,
  `operatorId` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `operatorName` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `periodEnd` date NOT NULL,
  `periodStart` date NOT NULL,
  `source` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANUAL',
  `updatedAt` datetime(3) NOT NULL,
  `verifiedAt` datetime(3) DEFAULT NULL,
  `verifiedBy` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `readings_nodeId_key` (`nodeId`),
  CONSTRAINT `readings_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `readings`
--

LOCK TABLES `readings` WRITE;
/*!40000 ALTER TABLE `readings` DISABLE KEYS */;
/*!40000 ALTER TABLE `readings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sensor_devices`
--

DROP TABLE IF EXISTS `sensor_devices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sensor_devices` (
  `id` int NOT NULL AUTO_INCREMENT,
  `deviceId` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `nodeId` int NOT NULL,
  `sensorType` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'FLOW_PRESSURE',
  `protocol` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'HTTP',
  `firmwareVersion` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `hardwareVersion` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `location` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `batteryLevel` double DEFAULT NULL,
  `signalStrength` int DEFAULT NULL,
  `installDate` datetime(3) DEFAULT NULL,
  `lastSeenAt` datetime(3) DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `config` json NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sensor_devices_deviceId_key` (`deviceId`),
  KEY `sensor_devices_nodeId_isActive_idx` (`nodeId`,`isActive`),
  CONSTRAINT `sensor_devices_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=192 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sensor_devices`
--

LOCK TABLES `sensor_devices` WRITE;
/*!40000 ALTER TABLE `sensor_devices` DISABLE KEYS */;
INSERT INTO `sensor_devices` VALUES (171,'SENSOR-SRC-MATA-AIR-1789368961790',190,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.792','2026-09-14 06:56:01.792'),(172,'SENSOR-SRC-INTAKE-CIK-1789368961822',191,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.823','2026-09-14 06:56:01.823'),(173,'SENSOR-PS-IPA-CIK-1789368961844',192,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.845','2026-09-14 06:56:01.845'),(174,'SENSOR-RES-RANCAMAYA-1789368961862',193,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.863','2026-09-14 06:56:01.863'),(175,'SENSOR-DIST-CIAWI-1789368961881',194,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.882','2026-09-14 06:56:01.882'),(176,'SENSOR-DIST-DEKENG-1789368961895',195,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.896','2026-09-14 06:56:01.896'),(177,'SENSOR-DMA-GG-PEPAYA-1789368961911',196,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.912','2026-09-14 06:56:01.912'),(178,'SENSOR-DMA-MUARA-SARI-1789368961927',197,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.928','2026-09-14 06:56:01.928'),(179,'SENSOR-DMA-SINDANG-RASA-1789368961944',198,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.945','2026-09-14 06:56:01.945'),(180,'SENSOR-DMA-BOGOR-BALCONY-1789368961960',199,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.961','2026-09-14 06:56:01.961'),(181,'SENSOR-DMA-BHAKTI-TARUNA-1789368961973',200,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.974','2026-09-14 06:56:01.974'),(182,'SENSOR-DMA-SKIP-INTAN-1789368961986',201,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:01.987','2026-09-14 06:56:01.987'),(183,'SENSOR-DMA-RIVELLA-1789368961999',202,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.000','2026-09-14 06:56:02.000'),(184,'SENSOR-DMA-BALCONY-GRANDE-1789368962014',203,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.015','2026-09-14 06:56:02.015'),(185,'SENSOR-DMA-INTAN-PAKUAN-1789368962037',204,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.039','2026-09-14 06:56:02.039'),(186,'SENSOR-DMA-CLUSTER-SUMMIT-1789368962058',205,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.059','2026-09-14 06:56:02.059'),(187,'SENSOR-DMA-UNITEX-1789368962079',206,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.081','2026-09-14 06:56:02.081'),(188,'SENSOR-DMA-KAMPUNG-RANCAMAYA-1789368962110',207,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.111','2026-09-14 06:56:02.111'),(189,'SENSOR-DMA-BALAI-DESA-1789368962187',208,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.188','2026-09-14 06:56:02.188'),(190,'SENSOR-DMA-BBR-1789368962225',209,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.226','2026-09-14 06:56:02.226'),(191,'SENSOR-DMA-PAKUAN-HILLS-1789368962240',210,'FLOW_PRESSURE','MQTT',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'{}','2026-09-14 06:56:02.241','2026-09-14 06:56:02.241');
/*!40000 ALTER TABLE `sensor_devices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `sessions`
--

DROP TABLE IF EXISTS `sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `sessions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` int NOT NULL,
  `refreshToken` varchar(512) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `userAgent` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ipAddress` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `revokedAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `sessions_refreshToken_key` (`refreshToken`),
  KEY `sessions_userId_idx` (`userId`),
  KEY `sessions_refreshToken_idx` (`refreshToken`),
  KEY `sessions_expiresAt_idx` (`expiresAt`),
  CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES (1,1,'99480e399b91e7f661559437389b20a3c005d5908581e772aed01f0a5a6a4ed9','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36','::1','2026-09-17 03:33:33.442','2026-09-10 03:33:51.124','2026-09-10 03:33:33.444'),(2,1,'f00a1331472a8945333da17aee92182198307181af1336bc044547733a20b506',NULL,NULL,'2026-09-17 03:33:51.127','2026-09-10 04:01:57.721','2026-09-10 03:33:51.129'),(3,1,'5595ea20cd589b7ae6328a7130164ce2db6169d67f383a734b9f57a67be5d09f','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36','::1','2026-09-17 04:02:06.094','2026-09-10 06:10:03.610','2026-09-10 04:02:06.095'),(4,1,'19cbd79d247c83b03def8c6ab91ac25aacd64730ae09639f1c759913d26cba0e','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36','::1','2026-09-17 06:10:16.046','2026-09-10 07:11:41.319','2026-09-10 06:10:16.047'),(5,1,'2efe4bf4fd93b2d0c9f67058b1c8cd6b6b07574b46c4bb0ea433eddac421c318','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36','::1','2026-09-17 07:26:34.299','2026-09-11 03:07:15.859','2026-09-10 07:26:34.300'),(6,1,'7b42900ab545fe79101c3177c521f5f6e898e4ca7912a5187eea3561360796db','Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36','::1','2026-09-21 00:34:50.525','2026-09-14 07:23:44.101','2026-09-14 00:34:50.528');
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `telemetry_aggregates`
--

DROP TABLE IF EXISTS `telemetry_aggregates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `telemetry_aggregates` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nodeId` int NOT NULL,
  `period` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `periodStart` timestamp(6) NOT NULL,
  `periodEnd` timestamp(6) NOT NULL,
  `avgFlowRate` double DEFAULT NULL,
  `minFlowRate` double DEFAULT NULL,
  `maxFlowRate` double DEFAULT NULL,
  `avgPressure` double DEFAULT NULL,
  `minPressure` double DEFAULT NULL,
  `maxPressure` double DEFAULT NULL,
  `totalVolume` double DEFAULT NULL,
  `uptimePct` double DEFAULT NULL,
  `sampleCount` int NOT NULL DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `telemetry_aggregates_nodeId_period_periodStart_key` (`nodeId`,`period`,`periodStart`),
  KEY `telemetry_aggregates_nodeId_periodStart_idx` (`nodeId`,`periodStart`),
  CONSTRAINT `telemetry_aggregates_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17297 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `telemetry_aggregates`
--

LOCK TABLES `telemetry_aggregates` WRITE;
/*!40000 ALTER TABLE `telemetry_aggregates` DISABLE KEYS */;
/*!40000 ALTER TABLE `telemetry_aggregates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `telemetry_logs`
--

DROP TABLE IF EXISTS `telemetry_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `telemetry_logs` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `nodeId` int NOT NULL,
  `flowRate` double DEFAULT NULL,
  `pressure` double DEFAULT NULL,
  `pumpStatus` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'OFF',
  `recordedAt` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `batteryLevel` double DEFAULT NULL,
  `quality` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'GOOD',
  `rawPayload` json DEFAULT NULL,
  `sensorDeviceId` int NOT NULL,
  `signalStrength` int DEFAULT NULL,
  `source` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'HTTP',
  `temperature` double DEFAULT NULL,
  `valvePosition` double DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `telemetry_logs_nodeId_idx` (`nodeId`),
  KEY `telemetry_logs_nodeId_recordedAt_idx` (`nodeId`,`recordedAt`),
  KEY `telemetry_logs_sensorDeviceId_recordedAt_idx` (`sensorDeviceId`,`recordedAt`),
  KEY `telemetry_logs_recordedAt_idx` (`recordedAt`),
  CONSTRAINT `telemetry_logs_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `telemetry_logs_sensorDeviceId_fkey` FOREIGN KEY (`sensorDeviceId`) REFERENCES `sensor_devices` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=198721 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `telemetry_logs`
--

LOCK TABLES `telemetry_logs` WRITE;
/*!40000 ALTER TABLE `telemetry_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `telemetry_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ADMIN',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `isFirstLogin` tinyint(1) NOT NULL DEFAULT '1',
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `lastPasswordChangeAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_username_key` (`username`),
  KEY `users_username_idx` (`username`),
  KEY `users_role_idx` (`role`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','$2b$12$oZaDeF.CnAwDZQTdobrRye1893FfX3H5K7UZ.vcC37.LzUXmGbtH.','Administrator','ADMIN',1,0,'2026-09-14 00:34:50.606','2026-09-10 03:33:51.111','2026-09-10 03:31:35.907','2026-09-14 00:34:50.607',NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zones`
--

DROP TABLE IF EXISTS `zones`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zones` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `zones_code_key` (`code`),
  UNIQUE KEY `zones_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zones`
--

LOCK TABLES `zones` WRITE;
/*!40000 ALTER TABLE `zones` DISABLE KEYS */;
INSERT INTO `zones` VALUES (1,'Z1','Zona 1 - Rancamaya','Zona produksi utama, area inti supply air bersih','2026-09-10 03:31:34.058','2026-09-10 03:31:34.058',NULL),(2,'Z2','Zona 2 - Ciawi','Zona distribusi selatan, area perumahan dan komersial','2026-09-10 03:31:34.067','2026-09-10 03:31:34.067',NULL);
/*!40000 ALTER TABLE `zones` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-14  8:08:39
