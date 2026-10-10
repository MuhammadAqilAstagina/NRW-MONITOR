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
  `id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `finished_at` datetime(3) DEFAULT NULL,
  `migration_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `logs` text COLLATE utf8mb4_unicode_ci,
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
INSERT INTO `_prisma_migrations` VALUES ('c9cfa641-e836-4ce1-be04-8328a559c540','1387a0f28a166c7e3236be535847e8a6a89f24e3e64d4065a73699dbc60d6047','2026-10-02 07:23:33.901','20260824033252_init',NULL,NULL,'2026-10-02 07:23:33.441',1),('e30bd64e-2c75-44eb-bfae-407a2513dede','a491b61e417d74ee0c96844cf14a28d74eb3feb3fe6549af6e4bed47b710b096',NULL,'20260824080841_add_annotation','A migration failed to apply. New migrations cannot be applied before the error is recovered from. Read more about how to resolve migration issues in a production database: https://pris.ly/d/migrate-resolve\n\nMigration name: 20260824080841_add_annotation\n\nDatabase error code: 1824\n\nDatabase error:\nFailed to open the referenced table \'Zone\'\n\nPlease check the query number 2 from the migration file.\n\n   0: sql_schema_connector::apply_migration::apply_script\n           with migration_name=\"20260824080841_add_annotation\"\n             at schema-engine\\connectors\\sql-schema-connector\\src\\apply_migration.rs:106\n   1: schema_core::commands::apply_migrations::Applying migration\n           with migration_name=\"20260824080841_add_annotation\"\n             at schema-engine\\core\\src\\commands\\apply_migrations.rs:91\n   2: schema_core::state::ApplyMigrations\n             at schema-engine\\core\\src\\state.rs:226',NULL,'2026-10-02 07:23:33.906',0);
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
  `color` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#FFE082',
  `label` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
-- Table structure for table `edges`
--

DROP TABLE IF EXISTS `edges`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `edges` (
  `id` int NOT NULL AUTO_INCREMENT,
  `fromNodeId` int NOT NULL,
  `toNodeId` int NOT NULL,
  `capacity` double DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `deletedAt` datetime(3) DEFAULT NULL,
  `diameter` double DEFAULT NULL,
  `direction` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'one_way',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `label` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `length` double DEFAULT NULL,
  `material` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `roughness` double DEFAULT '130',
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `edges_fromNodeId_toNodeId_key` (`fromNodeId`,`toNodeId`),
  KEY `edges_toNodeId_idx` (`toNodeId`),
  CONSTRAINT `edges_fromNodeId_fkey` FOREIGN KEY (`fromNodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `edges_toNodeId_fkey` FOREIGN KEY (`toNodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `edges`
--

LOCK TABLES `edges` WRITE;
/*!40000 ALTER TABLE `edges` DISABLE KEYS */;
INSERT INTO `edges` VALUES (1,33,34,NULL,'2026-10-07 05:59:15.381',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 05:59:15.381'),(2,34,35,NULL,'2026-10-07 06:08:15.143',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.143'),(3,34,47,NULL,'2026-10-07 06:08:15.177',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.177'),(4,35,36,NULL,'2026-10-07 06:08:15.201',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.201'),(5,35,37,NULL,'2026-10-07 06:08:15.227',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.227'),(6,35,38,NULL,'2026-10-07 06:08:15.253',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.253'),(7,35,39,NULL,'2026-10-07 06:08:15.279',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.279'),(8,35,40,NULL,'2026-10-07 06:08:15.308',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.308'),(9,35,41,NULL,'2026-10-07 06:08:15.335',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.335'),(10,39,42,NULL,'2026-10-07 06:08:15.361',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.361'),(11,39,43,NULL,'2026-10-07 06:08:15.386',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.386'),(12,39,44,NULL,'2026-10-07 06:08:15.414',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.414'),(13,39,45,NULL,'2026-10-07 06:08:15.441',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.441'),(14,39,46,NULL,'2026-10-07 06:08:15.468',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.468'),(15,47,48,NULL,'2026-10-07 06:08:15.495',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.495'),(16,47,49,NULL,'2026-10-07 06:08:15.522',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.522'),(17,47,50,NULL,'2026-10-07 06:08:15.549',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.549'),(18,50,51,NULL,'2026-10-07 06:08:15.577',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.577'),(19,50,52,NULL,'2026-10-07 06:08:15.609',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.609'),(20,49,53,NULL,'2026-10-07 06:08:15.636',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.636'),(21,55,56,NULL,'2026-10-07 06:08:15.665',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.665'),(22,56,57,NULL,'2026-10-07 06:08:15.694',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.694'),(23,57,47,NULL,'2026-10-07 06:08:15.721',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.721'),(24,54,47,NULL,'2026-10-07 06:08:15.753',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.753'),(25,58,59,NULL,'2026-10-07 06:08:15.781',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.781'),(26,62,61,NULL,'2026-10-07 06:08:15.809',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.809'),(27,61,60,NULL,'2026-10-07 06:08:15.837',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.837'),(28,59,61,NULL,'2026-10-07 06:08:15.865',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.865'),(29,63,64,NULL,'2026-10-07 06:08:15.892',NULL,NULL,'one_way',1,NULL,NULL,NULL,NULL,'2026-10-07 06:08:15.892');
/*!40000 ALTER TABLE `edges` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `meter_types`
--

DROP TABLE IF EXISTS `meter_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `meter_types` (
  `id` int NOT NULL AUTO_INCREMENT,
  `code` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `icon` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 0xF09F938A,
  `category` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `meter_types_code_key` (`code`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `meter_types`
--

LOCK TABLES `meter_types` WRITE;
/*!40000 ALTER TABLE `meter_types` DISABLE KEYS */;
INSERT INTO `meter_types` VALUES (1,'EM','Electromagnetic','📊','Distribusi','Meter electromagnetic - pengukuran aliran berbasis medan magnet','2026-10-05 01:30:04.296','2026-10-05 01:30:04.296',NULL),(2,'MK','Mekanik','🔧','Distribusi','Meter mekanik - pengukuran aliran berbasis putaran turbin','2026-10-05 01:30:04.296','2026-10-05 01:30:04.296',NULL),(3,'US','Ultrasonic','📡','Interkoneksi','Meter ultrasonic - pengukuran aliran berbasis gelombang ultrasonic','2026-10-05 01:30:04.296','2026-10-05 01:30:04.296',NULL),(4,'WAD','dawdad','📊',NULL,NULL,'2026-10-05 04:01:41.922','2026-10-05 04:01:44.383','2026-10-05 04:01:44.382');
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
  `code` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `color` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT '#1976D2',
  `category` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
INSERT INTO `node_types` VALUES (1,'SRC','Sumber (Mata Air/Intake)','#00BCD4','Produksi','Sumber air baku - mata air, intake sungai, atau reservoir','💧','2026-10-05 01:30:04.379','2026-10-05 02:55:35.485','2026-10-05 02:55:35.483'),(2,'PS','Pompa (Pump Station)','#E91E63','Produksi','Stasiun pompa untuk distribusi tekanan','🔧','2026-10-05 01:30:04.379','2026-10-05 02:55:40.825','2026-10-05 02:55:40.820'),(3,'RS','Ready SCADA','#FFD700','Produksi','Titik pengukuran otomatis via SCADA, real-time monitoring','📡','2026-10-05 01:30:04.379','2026-10-05 01:30:04.379',NULL),(4,'RES','Reservoir','#9C27B0','Distribusi','Penampungan air bersih, buffer storage','🏺','2026-10-05 01:30:04.379','2026-10-05 02:55:24.000','2026-10-05 02:55:23.998'),(5,'DMZ','DMZ Manual','#4CAF50','Distribusi','Distribusi dengan pencatatan manual di lapangan','📝','2026-10-05 01:30:04.379','2026-10-05 01:30:04.379',NULL),(6,'IRS','Interkoneksi SCADA','#F44336','Interkoneksi','Titik koneksi antar zona, pengukuran otomatis','🔗','2026-10-05 01:30:04.379','2026-10-05 01:30:04.379',NULL),(7,'IM','Interkoneksi Manual','#a85f00','Interkoneksi','Titik koneksi antar zona, pengukuran manual','🔗','2026-10-05 01:30:04.379','2026-10-05 02:56:10.221',NULL),(8,'DMA','DMA','#FF9800','DMA','District Metered Area - area pengukuran terpisah','📍','2026-10-05 01:30:04.379','2026-10-05 01:30:04.379',NULL),(9,'DM','DMA Manual','#F5DEB3','DMA','DMA dengan pencatatan data manual','📝','2026-10-05 01:30:04.379','2026-10-05 01:30:04.379',NULL),(10,'POMPA','POMPA','#1976D2','POMPA',NULL,'📊','2026-10-05 04:01:27.835','2026-10-05 04:01:27.835',NULL);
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
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `typeId` int NOT NULL,
  `location` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `lps` double NOT NULL DEFAULT '0',
  `sr` int DEFAULT NULL,
  `posX` double DEFAULT '0',
  `posY` double DEFAULT '0',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `currentPressure` double NOT NULL DEFAULT '0',
  `deletedAt` datetime(3) DEFAULT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `isLocked` tinyint(1) NOT NULL DEFAULT '0',
  `lastDataAt` datetime(3) DEFAULT NULL,
  `meterTypeId` int DEFAULT NULL,
  `meterTypeValue` double DEFAULT NULL,
  `nodeId` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `scadaCode` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ONLINE',
  `zoneId` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `nodes_nodeId_key` (`nodeId`),
  KEY `nodes_zoneId_idx` (`zoneId`),
  KEY `nodes_deletedAt_idx` (`deletedAt`),
  KEY `nodes_scadaCode_idx` (`scadaCode`),
  KEY `nodes_typeId_idx` (`typeId`),
  KEY `nodes_meterTypeId_fkey` (`meterTypeId`),
  CONSTRAINT `nodes_meterTypeId_fkey` FOREIGN KEY (`meterTypeId`) REFERENCES `meter_types` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `nodes_typeId_fkey` FOREIGN KEY (`typeId`) REFERENCES `node_types` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `nodes_zoneId_fkey` FOREIGN KEY (`zoneId`) REFERENCES `zones` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=65 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `nodes`
--

LOCK TABLES `nodes` WRITE;
/*!40000 ALTER TABLE `nodes` DISABLE KEYS */;
INSERT INTO `nodes` VALUES (33,'MATA AIR TANGKIL KAPASITAS (70039)',1,NULL,0,0,750,190,'2026-10-07 05:55:21.100','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'SRC-TANGKIL-70039','SCADA-001','ONLINE',1),(34,'KANDANG AYAM (114)',1,NULL,0,0,750,380,'2026-10-07 05:55:21.142','2026-10-09 03:02:17.522',0,NULL,NULL,1,0,'2026-10-09 03:02:17.519',NULL,NULL,'MTR-KANDANGAYAM-114','SCADA-002','ERROR',1),(35,'DISTRIBUSI CIAWI 12 dam 8',5,NULL,0,5604,625,570,'2026-10-07 05:55:21.172','2026-10-09 02:31:50.563',0,NULL,NULL,1,0,'2026-10-09 02:31:50.561',NULL,NULL,'DMZ-CIAWI-12','SCADA-003','ONLINE',1),(36,'DMA RIVELLA (70084)',8,NULL,0,798,1250,760,'2026-10-07 05:55:21.194','2026-10-09 02:31:50.563',0,NULL,NULL,1,0,'2026-10-09 02:31:50.561',NULL,NULL,'DMA-RIVELLA-70084','SCADA-004','ONLINE',1),(37,'DMA CLUSTER THE SUMMIT (70085)',8,NULL,0,332,1000,760,'2026-10-07 05:55:21.219','2026-10-09 02:54:56.088',0,NULL,NULL,1,0,'2026-10-09 02:54:56.087',NULL,NULL,'DMA-SUMMIT-70085','SCADA-005','ONLINE',1),(38,'WANGUN',5,NULL,0,962,750,760,'2026-10-07 05:55:21.245','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'WANGUN-70086','SCADA-006','ONLINE',1),(39,'JALUR RULITA (155)',1,NULL,0,4371,500,760,'2026-10-07 05:55:21.270','2026-10-09 02:57:21.557',0,NULL,NULL,1,0,'2026-10-09 02:57:21.554',NULL,NULL,'JALUR-RULITA-155','SCADA-007','ONLINE',1),(40,'DMA BOGOR BALCONY',9,NULL,0,133,250,760,'2026-10-07 05:55:21.295','2026-10-09 02:55:41.110',0,NULL,NULL,1,0,'2026-10-09 02:55:41.109',NULL,NULL,'DMA-BOGOR-BALCONY','SCADA-008','ONLINE',1),(41,'DMA BALCONY GRANDE',9,NULL,0,140,0,760,'2026-10-07 05:55:21.323','2026-10-09 02:27:55.254',0,NULL,NULL,1,0,'2026-10-09 02:27:55.253',NULL,NULL,'DMA-BALCONY-GRANDE','SCADA-009','ONLINE',1),(42,'DMA GG PEPAYA (70087)',8,NULL,0,469,0,950,'2026-10-07 05:55:21.353','2026-10-09 02:45:21.542',0,NULL,NULL,1,0,'2026-10-09 02:45:21.542',NULL,NULL,'DMA-PEPAYA-70087','SCADA-010','ONLINE',1),(43,'DMA MUARA SARI (70079)',8,NULL,0,1221,250,950,'2026-10-07 05:55:21.376','2026-10-09 03:00:02.457',0,NULL,NULL,1,0,'2026-10-09 03:00:02.456',NULL,NULL,'DMA-MUARASARI-70079','SCADA-011','OFFLINE',1),(44,'DMA SINDANG RASA (70086)',8,NULL,0,652,500,950,'2026-10-07 05:55:21.403','2026-10-09 02:31:50.563',0,NULL,NULL,1,0,'2026-10-09 02:31:50.561',NULL,NULL,'DMA-SINDANGRASA-70086','SCADA-012','ONLINE',1),(45,'DMA BHAKTI TARUNA (70077)',8,NULL,0,476,875,950,'2026-10-07 05:55:21.429','2026-10-09 02:43:52.295',0,NULL,NULL,1,0,'2026-10-09 02:43:52.294',NULL,NULL,'DMA-BHAKTI-70077','SCADA-013','ONLINE',1),(46,'DMA UNITEX (70076)',8,NULL,0,416,1125,950,'2026-10-07 05:55:21.452','2026-10-09 02:28:40.280',0,NULL,NULL,1,0,'2026-10-09 02:28:40.278',NULL,NULL,'DMA-UNITEX-70076','SCADA-014','ONLINE',1),(47,'DISTRIBUSI DEKENG',5,NULL,0,4356,1760,570,'2026-10-07 05:55:21.475','2026-10-09 02:59:17.425',0,NULL,NULL,1,0,'2026-10-09 02:59:17.424',NULL,NULL,'DMZ-DEKENG','SCADA-015','ONLINE',1),(48,'DMA KAMPUNG RANCAMAYA (70081)',8,NULL,0,1146,2125,760,'2026-10-07 05:55:21.511','2026-10-09 02:31:50.563',0,NULL,NULL,1,0,'2026-10-09 02:31:50.561',NULL,NULL,'DMA-RANCAMAYA-70081','SCADA-016','ONLINE',1),(49,'GG PALEM (154)',1,NULL,0,1162,1875,760,'2026-10-07 05:55:21.538','2026-10-07 09:02:36.403',0,NULL,NULL,1,0,'2026-10-07 09:02:36.402',NULL,NULL,'SRC-PALEM-154','SCADA-017','ONLINE',1),(50,'DEKENG (153)',1,NULL,0,2048,1500,760,'2026-10-07 05:55:21.565','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'SRC-DEKENG-153','SCADA-018','ONLINE',1),(51,'DMA BBR (70080)',8,NULL,0,1339,1375,950,'2026-10-07 05:55:21.590','2026-10-09 02:21:25.046',0,NULL,NULL,1,0,'2026-10-09 02:21:25.044',NULL,NULL,'DMA-BBR-70080','SCADA-019','ONLINE',1),(52,'DMA PAKUAN HILLS (70083)',8,NULL,0,621,1625,950,'2026-10-07 05:55:21.615','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'DMA-PAKUAN-70083','SCADA-020','ONLINE',1),(53,'DMA BALAI DESA (70082)',8,NULL,0,678,1875,950,'2026-10-07 05:55:21.638','2026-10-09 02:59:47.448',0,NULL,NULL,1,0,'2026-10-09 02:59:47.447',NULL,NULL,'DMA-BALAIDESA-70082','SCADA-021','OFFLINE',1),(54,'WARUNG NANGKA (RANCAMAYA) (70033)',1,NULL,0,1094,1619,330,'2026-10-07 05:55:21.659','2026-10-09 02:36:34.442',0,NULL,NULL,1,0,'2026-10-09 02:31:50.561',NULL,NULL,'SRC-WARUNGNANGKA-70033','SCADA-022','ONLINE',1),(55,'INTAKE CIKERETEG KAPASITAS 40 L/DET',10,NULL,0,0,1885,0,'2026-10-07 05:55:21.683','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'POMPA-CIKERETEG','SCADA-023','ONLINE',1),(56,'AIR BAKU IPA CIKERETEG',1,NULL,0,0,1885,190,'2026-10-07 05:55:21.707','2026-10-09 02:29:10.278',0,NULL,NULL,1,0,'2026-10-09 02:29:10.277',NULL,NULL,'SRC-BAKUCIKERETEG','SCADA-024','ONLINE',1),(57,'AIR BERSIH IPA CIKERETEG (70033)',1,NULL,0,0,1885,380,'2026-10-07 05:55:21.733','2026-10-09 02:30:25.315',0,NULL,NULL,1,0,'2026-10-09 02:30:25.313',NULL,NULL,'SRC-BERSIHCIKERETEG','SCADA-025','ONLINE',1),(58,'ZONA 2 BELAKANG RESS 9000',6,NULL,0,0,2135,0,'2026-10-07 05:55:21.754','2026-10-09 03:01:25.166',0,NULL,NULL,1,0,'2026-10-09 03:01:25.165',NULL,NULL,'IRS-ZONA2-9000','SCADA-026','ONLINE',1),(59,'POMPA INTAN PAKUAN',10,NULL,0,0,2135,190,'2026-10-07 05:55:21.775','2026-10-09 02:23:10.102',0,NULL,NULL,1,0,'2026-10-09 02:23:10.100',NULL,NULL,'POMPA-INTANPAKUA','SCADA-027','ONLINE',1),(60,'DMA SKIP INTAN PAKUAN (70088)',8,NULL,0,403,2260,570,'2026-10-07 05:55:21.800','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'DMA-SKIPINTAN-70088','SCADA-028','ONLINE',1),(61,'INTAN PAKUAN DSK',10,NULL,0,3824,2260,380,'2026-10-07 05:55:21.822','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'POMPA-INTAN-DSK','SCADA-029','ONLINE',1),(62,'ZONA 4 PIPA 1000',7,NULL,0,0,2385,190,'2026-10-07 05:55:21.846','2026-10-09 02:58:24.684',0,NULL,NULL,1,0,'2026-10-09 02:58:24.683',NULL,NULL,'IM-ZONA4-1000','SCADA-030','ONLINE',1),(63,'UNITEX',7,NULL,0,0,2635,0,'2026-10-07 05:55:21.867','2026-10-09 02:45:21.542',0,NULL,NULL,1,0,'2026-10-09 02:45:21.542',NULL,NULL,'IM-UNITEX','SCADA-031','ONLINE',1),(64,'TAJUR KOMPLEK PPAKUAN',10,NULL,0,0,2635,190,'2026-10-07 05:55:21.891','2026-10-09 02:57:32.375',0,NULL,NULL,1,0,'2026-10-09 02:57:32.372',NULL,NULL,'POMPA-TAJUR','SCADA-032','OFFLINE',1);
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
  `calculationMethod` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'STANDARD',
  `computedAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `computedBy` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SYSTEM',
  `notes` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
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
  `notes` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `nrw` double DEFAULT NULL,
  `operatorId` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `operatorName` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `periodEnd` date NOT NULL,
  `periodStart` date NOT NULL,
  `source` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'MANUAL',
  `updatedAt` datetime(3) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `readings_nodeId_key` (`nodeId`),
  CONSTRAINT `readings_nodeId_fkey` FOREIGN KEY (`nodeId`) REFERENCES `nodes` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `readings`
--

LOCK TABLES `readings` WRITE;
/*!40000 ALTER TABLE `readings` DISABLE KEYS */;
/*!40000 ALTER TABLE `readings` ENABLE KEYS */;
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
  `refreshToken` varchar(512) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiresAt` datetime(3) NOT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `sessions_refreshToken_key` (`refreshToken`),
  KEY `sessions_userId_idx` (`userId`),
  KEY `sessions_refreshToken_idx` (`refreshToken`),
  CONSTRAINT `sessions_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `sessions`
--

LOCK TABLES `sessions` WRITE;
/*!40000 ALTER TABLE `sessions` DISABLE KEYS */;
INSERT INTO `sessions` VALUES (12,1,'f0b23b3fc5374465574b72dca999020d28bf41a51dcfbc8f6f53469e8bfeb64e','2026-10-14 08:01:36.213','2026-10-07 08:01:36.215'),(13,1,'eb22e0144b7686396fce0f193ca81615230d663e5467c5a1e7ea0e98ceb62b54','2026-10-14 08:26:26.782','2026-10-07 08:26:26.784'),(14,1,'fce5d10989a8bc3555d73e880e47b872c4062105a30a95f63648298b4f741b86','2026-10-16 02:01:28.107','2026-10-09 02:01:28.109');
/*!40000 ALTER TABLE `sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int NOT NULL AUTO_INCREMENT,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'ADMIN',
  `isActive` tinyint(1) NOT NULL DEFAULT '1',
  `isFirstLogin` tinyint(1) NOT NULL DEFAULT '1',
  `lastLoginAt` datetime(3) DEFAULT NULL,
  `lastPasswordChangeAt` datetime(3) DEFAULT NULL,
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `users_username_key` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'admin','$2b$12$6rAkYcKj7osLJZa4XQhmxu5yHtFLG1a3gkGH6xBbxHv5lP0DoisJm','Administrator','ADMIN',1,0,'2026-10-09 02:01:28.125','2026-10-06 07:07:07.178','2026-10-02 08:21:29.858','2026-10-09 02:01:28.127',NULL);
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
  `code` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(191) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(191) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `targetNRW` double NOT NULL DEFAULT '25',
  `createdAt` datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` datetime(3) NOT NULL,
  `deletedAt` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `zones_code_key` (`code`),
  UNIQUE KEY `zones_name_key` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zones`
--

LOCK TABLES `zones` WRITE;
/*!40000 ALTER TABLE `zones` DISABLE KEYS */;
INSERT INTO `zones` VALUES (1,'Z1','ZONA 1','test',25,'2026-10-05 04:21:23.118','2026-10-05 04:21:23.118',NULL);
/*!40000 ALTER TABLE `zones` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping routines for database 'nrw_monitor'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-10-10  8:58:11
