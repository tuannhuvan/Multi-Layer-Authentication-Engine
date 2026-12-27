/*M!999999\- enable the sandbox mode */ 
-- MariaDB dump 10.19  Distrib 10.11.20-MariaDB, for Win64 (AMD64)
--
-- Host: 127.0.0.1    Database: authshield_staging
-- ------------------------------------------------------
-- Server version	10.11.20-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `account_change_events`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `account_change_events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `actor` varchar(80) NOT NULL,
  `target_username` varchar(80) NOT NULL,
  `previous_state` text NOT NULL,
  `next_state` text NOT NULL,
  `occurred_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `actor` (`actor`),
  KEY `target_username` (`target_username`),
  CONSTRAINT `account_change_events_ibfk_1` FOREIGN KEY (`actor`) REFERENCES `accounts` (`username`),
  CONSTRAINT `account_change_events_ibfk_2` FOREIGN KEY (`target_username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=54 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_change_events`
--

/*!40000 ALTER TABLE `account_change_events` DISABLE KEYS */;
INSERT INTO `account_change_events` VALUES
(1,'admin_root','fixed_test_1797899365','{}','{\"username\":\"fixed_test_1797899365\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797899365\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:29:25'),
(2,'admin_root','fixed_test_1797899365','{\"username\":\"fixed_test_1797899365\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797899365\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"fixed_test_1797899365\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797899365\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:29:25'),
(3,'admin_root','fixed_test_1797900421','{}','{\"username\":\"fixed_test_1797900421\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797900421\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:47:02'),
(4,'admin_root','fixed_test_1797900421','{\"username\":\"fixed_test_1797900421\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797900421\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"fixed_test_1797900421\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797900421\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:47:02'),
(5,'admin_root','history_test_1797900497','{}','{\"username\":\"history_test_1797900497\",\"full_name\":\"Kiểm thử bảo toàn lịch sử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:48:18'),
(6,'admin_root','fl_1797900663691735_t','{}','{\"username\":\"fl_1797900663691735_t\",\"full_name\":\"Flutter probe ROLE_TEACHER\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"FL1797900663691735\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:51:04'),
(7,'admin_root','fl_1797900663691735_b','{}','{\"username\":\"fl_1797900663691735_b\",\"full_name\":\"Flutter probe ROLE_BOARD\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:51:04'),
(8,'admin_root','fl_1797900663691735_s','{}','{\"username\":\"fl_1797900663691735_s\",\"full_name\":\"Flutter probe ROLE_STUDENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FS1797900663691735\"],\"lmsAssignments\":[]}','2026-12-22 00:51:05'),
(9,'admin_root','fl_1797900663691735_p','{}','{\"username\":\"fl_1797900663691735_p\",\"full_name\":\"Flutter probe ROLE_PARENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_PARENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FS1797900663691735\"],\"lmsAssignments\":[]}','2026-12-22 00:51:05'),
(10,'admin_root','native_probe_1797900845811','{}','{\"username\":\"native_probe_1797900845811\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797900845811\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:54:06'),
(11,'admin_root','native_probe_1797900845811','{\"username\":\"native_probe_1797900845811\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797900845811\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"native_probe_1797900845811\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797900845811\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 00:54:06'),
(12,'admin_root','case_test_1797902064','{}','{\"username\":\"case_test_1797902064\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:14:25'),
(13,'admin_root','case_test_1797902064','{\"username\":\"case_test_1797902064\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"99df0076-29c1-4d67-afcf-a3794d74b049\",\"class_id\":\"12A1\",\"semester_id\":\"TERM-2026-HK1\",\"subject_id\":\"3f628d50-684b-4ee6-b834-0b25c4480431\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"case_test_1797902064\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"99df0076-29c1-4d67-afcf-a3794d74b049\",\"class_id\":\"12A1\",\"semester_id\":\"TERM-2026-HK1\",\"subject_id\":\"3f628d50-684b-4ee6-b834-0b25c4480431\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 01:14:26'),
(14,'admin_root','fixed_test_1797902069','{}','{\"username\":\"fixed_test_1797902069\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902069\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:14:29'),
(15,'admin_root','fixed_test_1797902069','{\"username\":\"fixed_test_1797902069\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902069\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"fixed_test_1797902069\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902069\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:14:29'),
(16,'admin_root','case_test_1797902542','{}','{\"username\":\"case_test_1797902542\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:22:23'),
(17,'admin_root','case_test_1797902542','{\"username\":\"case_test_1797902542\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"601010aa-740b-4718-86ab-346f8ccda376\",\"class_id\":\"12A1\",\"semester_id\":\"TERM-2026-HK1\",\"subject_id\":\"4968843f-6c08-449d-84db-203f49e7243d\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"case_test_1797902542\",\"full_name\":\"Kiểm thử định danh canonical\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"601010aa-740b-4718-86ab-346f8ccda376\",\"class_id\":\"12A1\",\"semester_id\":\"TERM-2026-HK1\",\"subject_id\":\"4968843f-6c08-449d-84db-203f49e7243d\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 01:22:24'),
(18,'admin_root','fixed_test_1797902547','{}','{\"username\":\"fixed_test_1797902547\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902547\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:22:28'),
(19,'admin_root','fixed_test_1797902547','{\"username\":\"fixed_test_1797902547\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902547\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"fixed_test_1797902547\",\"full_name\":\"Giáo viên kiểm thử\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"T1797902547\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:22:28'),
(20,'admin_root','native_probe_1797902816600','{}','{\"username\":\"native_probe_1797902816600\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797902816600\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:26:57'),
(21,'admin_root','native_probe_1797902816600','{\"username\":\"native_probe_1797902816600\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797902816600\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"native_probe_1797902816600\",\"full_name\":\"Tài khoản kiểm thử Native\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_1797902816600\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:26:57'),
(22,'admin_root','fl_1797902882076161_t','{}','{\"username\":\"fl_1797902882076161_t\",\"full_name\":\"Flutter probe ROLE_TEACHER\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"FL1797902882076161\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:28:02'),
(23,'admin_root','fl_1797902882076161_b','{}','{\"username\":\"fl_1797902882076161_b\",\"full_name\":\"Flutter probe ROLE_BOARD\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 01:28:03'),
(24,'admin_root','fl_1797902882076161_s','{}','{\"username\":\"fl_1797902882076161_s\",\"full_name\":\"Flutter probe ROLE_STUDENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FS1797902882076161\"],\"lmsAssignments\":[]}','2026-12-22 01:28:03'),
(25,'admin_root','fl_1797902882076161_p','{}','{\"username\":\"fl_1797902882076161_p\",\"full_name\":\"Flutter probe ROLE_PARENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_PARENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FS1797902882076161\"],\"lmsAssignments\":[]}','2026-12-22 01:28:03'),
(26,'admin_root','sign_teacher_8d9d0b6a76f1','{}','{\"username\":\"sign_teacher_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Maker 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG8d9d0b6a76f1\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:08:08'),
(27,'admin_root','sign_board_8d9d0b6a76f1','{}','{\"username\":\"sign_board_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Checker 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:08:08'),
(28,'admin_root','sign_student_8d9d0b6a76f1','{}','{\"username\":\"sign_student_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Learner 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA8D9D0B6A76F1\"],\"lmsAssignments\":[]}','2026-12-22 13:08:09'),
(29,'admin_root','sign_teacher_e0cb2d8f1853','{}','{\"username\":\"sign_teacher_e0cb2d8f1853\",\"full_name\":\"Ký fixture Maker e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SGe0cb2d8f1853\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:28:49'),
(30,'admin_root','sign_board_e0cb2d8f1853','{}','{\"username\":\"sign_board_e0cb2d8f1853\",\"full_name\":\"Ký fixture Checker e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:28:50'),
(31,'admin_root','sign_student_e0cb2d8f1853','{}','{\"username\":\"sign_student_e0cb2d8f1853\",\"full_name\":\"Ký fixture Learner e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGAE0CB2D8F1853\"],\"lmsAssignments\":[]}','2026-12-22 13:28:50'),
(32,'admin_root','sign_teacher_4755fd0c142b','{}','{\"username\":\"sign_teacher_4755fd0c142b\",\"full_name\":\"Ký fixture Maker 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG4755fd0c142b\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:34:35'),
(33,'admin_root','sign_board_4755fd0c142b','{}','{\"username\":\"sign_board_4755fd0c142b\",\"full_name\":\"Ký fixture Checker 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:34:35'),
(34,'admin_root','sign_student_4755fd0c142b','{}','{\"username\":\"sign_student_4755fd0c142b\",\"full_name\":\"Ký fixture Learner 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA4755FD0C142B\"],\"lmsAssignments\":[]}','2026-12-22 13:34:36'),
(35,'admin_root','sign_board_4755fd0c142b','{\"username\":\"sign_board_4755fd0c142b\",\"full_name\":\"Ký fixture Checker 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"sign_board_4755fd0c142b\",\"full_name\":\"Ký fixture Checker 4755fd0c142b\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(36,'admin_root','sign_board_8d9d0b6a76f1','{\"username\":\"sign_board_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Checker 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"sign_board_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Checker 8d9d0b6a76f1\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(37,'admin_root','sign_board_e0cb2d8f1853','{\"username\":\"sign_board_e0cb2d8f1853\",\"full_name\":\"Ký fixture Checker e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"sign_board_e0cb2d8f1853\",\"full_name\":\"Ký fixture Checker e0cb2d8f1853\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\"],\"assignedClasses\":[],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(38,'admin_root','sign_student_4755fd0c142b','{\"username\":\"sign_student_4755fd0c142b\",\"full_name\":\"Ký fixture Learner 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA4755FD0C142B\"],\"lmsAssignments\":[]}','{\"username\":\"sign_student_4755fd0c142b\",\"full_name\":\"Ký fixture Learner 4755fd0c142b\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA4755FD0C142B\"],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(39,'admin_root','sign_student_8d9d0b6a76f1','{\"username\":\"sign_student_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Learner 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA8D9D0B6A76F1\"],\"lmsAssignments\":[]}','{\"username\":\"sign_student_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Learner 8d9d0b6a76f1\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGA8D9D0B6A76F1\"],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(40,'admin_root','sign_student_e0cb2d8f1853','{\"username\":\"sign_student_e0cb2d8f1853\",\"full_name\":\"Ký fixture Learner e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGAE0CB2D8F1853\"],\"lmsAssignments\":[]}','{\"username\":\"sign_student_e0cb2d8f1853\",\"full_name\":\"Ký fixture Learner e0cb2d8f1853\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"SGAE0CB2D8F1853\"],\"lmsAssignments\":[]}','2026-12-22 13:47:14'),
(41,'admin_root','sign_teacher_4755fd0c142b','{\"username\":\"sign_teacher_4755fd0c142b\",\"full_name\":\"Ký fixture Maker 4755fd0c142b\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG4755fd0c142b\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"0227082d-37f6-485f-8128-8396713a31ae\",\"class_id\":\"SG4755fd0c142b\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"sign_teacher_4755fd0c142b\",\"full_name\":\"Ký fixture Maker 4755fd0c142b\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG4755fd0c142b\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"0227082d-37f6-485f-8128-8396713a31ae\",\"class_id\":\"SG4755fd0c142b\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 13:47:14'),
(42,'admin_root','sign_teacher_8d9d0b6a76f1','{\"username\":\"sign_teacher_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Maker 8d9d0b6a76f1\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG8d9d0b6a76f1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"032652bb-caa6-4637-b8ae-daa646c2ddad\",\"class_id\":\"SG8d9d0b6a76f1\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"sign_teacher_8d9d0b6a76f1\",\"full_name\":\"Ký fixture Maker 8d9d0b6a76f1\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SG8d9d0b6a76f1\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"032652bb-caa6-4637-b8ae-daa646c2ddad\",\"class_id\":\"SG8d9d0b6a76f1\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 13:47:14'),
(43,'admin_root','sign_teacher_e0cb2d8f1853','{\"username\":\"sign_teacher_e0cb2d8f1853\",\"full_name\":\"Ký fixture Maker e0cb2d8f1853\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SGe0cb2d8f1853\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"e3004198-8633-4878-b681-937149cbb3bc\",\"class_id\":\"SGe0cb2d8f1853\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"sign_teacher_e0cb2d8f1853\",\"full_name\":\"Ký fixture Maker e0cb2d8f1853\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_BOARD\",\"ROLE_TEACHER\"],\"assignedClasses\":[\"12A1\",\"SGe0cb2d8f1853\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"e3004198-8633-4878-b681-937149cbb3bc\",\"class_id\":\"SGe0cb2d8f1853\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 13:47:14'),
(44,'admin_root','native_device_1797949055948','{}','{\"username\":\"native_device_1797949055948\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949055948\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 14:17:37'),
(45,'admin_root','native_device_1797949055948','{\"username\":\"native_device_1797949055948\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949055948\"],\"studentCodes\":[],\"lmsAssignments\":[]}','{\"username\":\"native_device_1797949055948\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949055948\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 14:24:28'),
(46,'admin_root','native_device_1797949854670','{}','{\"username\":\"native_device_1797949854670\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949854670\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 14:30:56'),
(47,'admin_root','native_device_1797949854670','{\"username\":\"native_device_1797949854670\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949854670\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"27827fb8-a014-4db8-86f4-87e532521ea9\",\"class_id\":\"NATIVE_DEVICE_1797949854670\",\"semester_id\":\"46e01b44-93ed-4911-bf37-4a4dcee936d6\",\"subject_id\":\"cfdcde69-bec1-4a2e-b580-57f13d761723\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"native_device_1797949854670\",\"full_name\":\"Thiết bị Native staging\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"NATIVE_DEVICE_1797949854670\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"27827fb8-a014-4db8-86f4-87e532521ea9\",\"class_id\":\"NATIVE_DEVICE_1797949854670\",\"semester_id\":\"46e01b44-93ed-4911-bf37-4a4dcee936d6\",\"subject_id\":\"cfdcde69-bec1-4a2e-b580-57f13d761723\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 14:32:04'),
(48,'admin_root','fd_b0fbb250d203_teacher','{}','{\"username\":\"fd_b0fbb250d203_teacher\",\"full_name\":\"Device fixture ROLE_TEACHER\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"FDb0fbb250d203\"],\"studentCodes\":[],\"lmsAssignments\":[]}','2026-12-22 14:46:58'),
(49,'admin_root','fd_b0fbb250d203_student','{}','{\"username\":\"fd_b0fbb250d203_student\",\"full_name\":\"Device fixture ROLE_STUDENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','2026-12-22 14:46:58'),
(50,'admin_root','fd_b0fbb250d203_parent','{}','{\"username\":\"fd_b0fbb250d203_parent\",\"full_name\":\"Device fixture ROLE_PARENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_PARENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','2026-12-22 14:46:58'),
(51,'admin_root','fd_b0fbb250d203_teacher','{\"username\":\"fd_b0fbb250d203_teacher\",\"full_name\":\"Device fixture ROLE_TEACHER\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"FDb0fbb250d203\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"10bc1266-773e-491b-bf91-4e6650bc001d\",\"class_id\":\"FDb0fbb250d203\",\"semester_id\":\"a552800e-f1d9-48ab-8907-acff4181ae41\",\"subject_id\":\"ef992cb6-a676-461a-8a8b-03cd2382253c\",\"status\":\"ACTIVE\",\"version\":0}]}','{\"username\":\"fd_b0fbb250d203_teacher\",\"full_name\":\"Device fixture ROLE_TEACHER\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_TEACHER\"],\"assignedClasses\":[\"FDb0fbb250d203\"],\"studentCodes\":[],\"lmsAssignments\":[{\"id\":\"10bc1266-773e-491b-bf91-4e6650bc001d\",\"class_id\":\"FDb0fbb250d203\",\"semester_id\":\"a552800e-f1d9-48ab-8907-acff4181ae41\",\"subject_id\":\"ef992cb6-a676-461a-8a8b-03cd2382253c\",\"status\":\"ACTIVE\",\"version\":0}]}','2026-12-22 14:47:03'),
(52,'admin_root','fd_b0fbb250d203_student','{\"username\":\"fd_b0fbb250d203_student\",\"full_name\":\"Device fixture ROLE_STUDENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','{\"username\":\"fd_b0fbb250d203_student\",\"full_name\":\"Device fixture ROLE_STUDENT\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_STUDENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','2026-12-22 14:47:03'),
(53,'admin_root','fd_b0fbb250d203_parent','{\"username\":\"fd_b0fbb250d203_parent\",\"full_name\":\"Device fixture ROLE_PARENT\",\"enabled\":true,\"is_admin\":false,\"version\":0,\"roles\":[\"ROLE_PARENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','{\"username\":\"fd_b0fbb250d203_parent\",\"full_name\":\"Device fixture ROLE_PARENT\",\"enabled\":false,\"is_admin\":false,\"version\":1,\"roles\":[\"ROLE_PARENT\"],\"assignedClasses\":[],\"studentCodes\":[\"FDAB0FBB250D203\"],\"lmsAssignments\":[]}','2026-12-22 14:47:03');
/*!40000 ALTER TABLE `account_change_events` ENABLE KEYS */;

--
-- Table structure for table `account_roles`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `account_roles` (
  `username` varchar(80) NOT NULL,
  `role_name` varchar(30) NOT NULL,
  PRIMARY KEY (`username`,`role_name`),
  CONSTRAINT `account_roles_ibfk_1` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `account_roles`
--

/*!40000 ALTER TABLE `account_roles` DISABLE KEYS */;
INSERT INTO `account_roles` VALUES
('admin_root','ROLE_ADMIN'),
('case_test_1797902064','ROLE_BOARD'),
('case_test_1797902064','ROLE_TEACHER'),
('case_test_1797902542','ROLE_BOARD'),
('case_test_1797902542','ROLE_TEACHER'),
('fd_b0fbb250d203_parent','ROLE_PARENT'),
('fd_b0fbb250d203_student','ROLE_STUDENT'),
('fd_b0fbb250d203_teacher','ROLE_TEACHER'),
('fixed_test_1797899365','ROLE_TEACHER'),
('fixed_test_1797900421','ROLE_TEACHER'),
('fixed_test_1797902069','ROLE_TEACHER'),
('fixed_test_1797902547','ROLE_TEACHER'),
('fl_1797900663691735_b','ROLE_BOARD'),
('fl_1797900663691735_p','ROLE_PARENT'),
('fl_1797900663691735_s','ROLE_STUDENT'),
('fl_1797900663691735_t','ROLE_TEACHER'),
('fl_1797902882076161_b','ROLE_BOARD'),
('fl_1797902882076161_p','ROLE_PARENT'),
('fl_1797902882076161_s','ROLE_STUDENT'),
('fl_1797902882076161_t','ROLE_TEACHER'),
('gv_kiem_pho_ht_01','ROLE_BOARD'),
('gv_kiem_pho_ht_01','ROLE_TEACHER'),
('gv_thinh_giang_01','ROLE_TEACHER'),
('hieu_truong_01','ROLE_BOARD'),
('history_test_1797900497','ROLE_TEACHER'),
('hs_nguyen_an_12a1','ROLE_STUDENT'),
('native_device_1797949055948','ROLE_TEACHER'),
('native_device_1797949854670','ROLE_TEACHER'),
('native_probe_1797900845811','ROLE_TEACHER'),
('native_probe_1797902816600','ROLE_TEACHER'),
('ph_nguyen_van_hai','ROLE_PARENT'),
('sign_board_4755fd0c142b','ROLE_BOARD'),
('sign_board_8d9d0b6a76f1','ROLE_BOARD'),
('sign_board_e0cb2d8f1853','ROLE_BOARD'),
('sign_student_4755fd0c142b','ROLE_STUDENT'),
('sign_student_8d9d0b6a76f1','ROLE_STUDENT'),
('sign_student_e0cb2d8f1853','ROLE_STUDENT'),
('sign_teacher_4755fd0c142b','ROLE_BOARD'),
('sign_teacher_4755fd0c142b','ROLE_TEACHER'),
('sign_teacher_8d9d0b6a76f1','ROLE_BOARD'),
('sign_teacher_8d9d0b6a76f1','ROLE_TEACHER'),
('sign_teacher_e0cb2d8f1853','ROLE_BOARD'),
('sign_teacher_e0cb2d8f1853','ROLE_TEACHER');
/*!40000 ALTER TABLE `account_roles` ENABLE KEYS */;

--
-- Table structure for table `accounts`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `accounts` (
  `username` varchar(80) NOT NULL,
  `full_name` varchar(180) NOT NULL,
  `password_hash` varchar(100) NOT NULL,
  `enabled` tinyint(1) NOT NULL DEFAULT 1,
  `is_admin` tinyint(1) NOT NULL DEFAULT 0,
  `default_scope` varchar(20) NOT NULL,
  `failed_attempts` int(11) NOT NULL DEFAULT 0,
  `locked_until` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `accounts`
--

/*!40000 ALTER TABLE `accounts` DISABLE KEYS */;
INSERT INTO `accounts` VALUES
('admin_root','Quản trị hệ thống','$2a$12$QLteZO.XkLs/rV8HH04jF./aQULoYbEfr8ufZUvW65rD8zUe.zwWG',1,1,'ADMIN',0,NULL,'2026-12-21 18:16:29',0),
('case_test_1797902064','Kiểm thử định danh canonical','$2a$12$lt1sGRpEvrJ9/XWUToM62ud5/7.T/WXzznjtD0Z7BNU9fDaCY43sK',0,0,'TEACHER',0,NULL,'2026-12-22 01:14:25',1),
('case_test_1797902542','Kiểm thử định danh canonical','$2a$12$Sl.neQENmFGRZUNaBxkydOuRt3YR3Tzy0eW1iUZ1.eH2awG9bfXwa',0,0,'TEACHER',0,NULL,'2026-12-22 01:22:23',1),
('fd_b0fbb250d203_parent','Device fixture ROLE_PARENT','$2a$12$iw75vey1kBuso6rBjeSJHON3mMKha9KqayXAVzJuwXmp4k7OCUKi2',0,0,'STUDENT',0,NULL,'2026-12-22 14:46:58',1),
('fd_b0fbb250d203_student','Device fixture ROLE_STUDENT','$2a$12$sdnAZhJMm8/pbYLJ7./DQO25D9SC34CjUnbKbgUcX3i0XidHCMi1G',0,0,'STUDENT',1,NULL,'2026-12-22 14:46:58',1),
('fd_b0fbb250d203_teacher','Device fixture ROLE_TEACHER','$2a$12$PR.AsX/j8sXppoodelUmceIm5wFq9O30QyyvYjK6E/6JHZGqkWD12',0,0,'TEACHER',0,NULL,'2026-12-22 14:46:58',1),
('fixed_test_1797899365','Giáo viên kiểm thử','$2a$12$4mtbIaE5LPh4j57b1DIQbeXw2fpg.DkQbT5NECUILq/1vAocQeane',0,0,'TEACHER',0,NULL,'2026-12-22 00:29:25',1),
('fixed_test_1797900421','Giáo viên kiểm thử','$2a$12$nmqD/MVacDzApVtEeZSdyufWIvw8fYgeElqzs8k59pfDpSNGd8TKu',0,0,'TEACHER',0,NULL,'2026-12-22 00:47:02',1),
('fixed_test_1797902069','Giáo viên kiểm thử','$2a$12$fSsITsvfs0QgfUAGy9xmQOTte4Z0fhhezsP44OqiyGIXOvkRXHhEW',0,0,'TEACHER',0,NULL,'2026-12-22 01:14:29',1),
('fixed_test_1797902547','Giáo viên kiểm thử','$2a$12$DubKKCi18VpZJvmT3MyPQ.bQjKtrBqtn/NJBBsbkEDF8NG70W9Zvu',0,0,'TEACHER',0,NULL,'2026-12-22 01:22:28',1),
('fl_1797900663691735_b','Flutter probe ROLE_BOARD','$2a$12$FCDMqtYFGX0y3YT1qWL8NuXkGE/2dc4lgCcItRNGFhe44CvJgZAC2',1,0,'BOARD',0,NULL,'2026-12-22 00:51:04',0),
('fl_1797900663691735_p','Flutter probe ROLE_PARENT','$2a$12$0ETBT8bI3xDcCWvoamsgsevPwZDsJyV3Gzn38LBEO6SSkTrGOICEC',1,0,'STUDENT',0,NULL,'2026-12-22 00:51:05',0),
('fl_1797900663691735_s','Flutter probe ROLE_STUDENT','$2a$12$2AYiq2TvOL05xgwc6ZK3L.q77waWzRfHSb/1kCiPicJamCgmhL6.2',1,0,'STUDENT',0,NULL,'2026-12-22 00:51:05',0),
('fl_1797900663691735_t','Flutter probe ROLE_TEACHER','$2a$12$49w78pWvYEYKFDp0kUois.yso8yg6ANYvPaMVEir5jMsLibQcZrzm',1,0,'TEACHER',0,NULL,'2026-12-22 00:51:04',0),
('fl_1797902882076161_b','Flutter probe ROLE_BOARD','$2a$12$Q4.f9/cep4NqATqT53dbYuq8oWMhPhVfdJ9mtFMdcsVHWsNgsqGue',1,0,'BOARD',0,NULL,'2026-12-22 01:28:03',0),
('fl_1797902882076161_p','Flutter probe ROLE_PARENT','$2a$12$rDMcC2aa.ec3BktbUmYzW.pG4w0dhB3ZXi6VpLxUOMukj6LymRtf.',1,0,'STUDENT',0,NULL,'2026-12-22 01:28:03',0),
('fl_1797902882076161_s','Flutter probe ROLE_STUDENT','$2a$12$H.s1YL0gXjE7FBS.W4oifuvJ15OpyXbQ/oceUp.31fFDwAtpyLJqS',1,0,'STUDENT',0,NULL,'2026-12-22 01:28:03',0),
('fl_1797902882076161_t','Flutter probe ROLE_TEACHER','$2a$12$jOh3TWHNN0TbiC8uyd.Fm.qoG8wLW4cQ101O4v9zIA3keUfMeFYQe',1,0,'TEACHER',0,NULL,'2026-12-22 01:28:02',0),
('gv_kiem_pho_ht_01','TS. Nguyễn Văn Minh','$2a$12$nIgAjEbBT0fM930KlBGx5ObsyR9EJREE32Fjm.qqMwbjH3Mji9F2m',1,0,'TEACHER',0,NULL,'2026-12-21 18:16:28',0),
('gv_thinh_giang_01','ThS. Phạm Quốc Tuấn','$2a$12$IjyCY.cqasuq91vQJcNZw.xiH7IwqKSWbKShbxKck2ZYLV75M8rBe',1,0,'TEACHER',0,NULL,'2026-12-21 18:16:28',0),
('hieu_truong_01','NGƯT. Trần Thị Thu Hà','$2a$12$c2OXoeK8eoIHqd577adzque9ua7oXn9BnBFjOdt5ovOY.XKNCNThW',1,0,'BOARD',0,NULL,'2026-12-21 18:16:28',0),
('history_test_1797900497','Kiểm thử bảo toàn lịch sử','$2a$12$WZ1N0OexGkPTssOXKvQ3kusPBgT9RWWUk.ToCTq.eWR6i8DhKF0CK',1,0,'TEACHER',0,NULL,'2026-12-22 00:48:18',0),
('hs_nguyen_an_12a1','Nguyễn Hải An','$2a$12$aWeObdmret1vIwSGBqS60.J6WnpnXbWxidkT/NOQW6Vosb/4ljkp6',1,0,'STUDENT',0,NULL,'2026-12-21 18:16:29',0),
('native_device_1797949055948','Thiết bị Native staging','$2a$12$VWehY6NwHiCZgjlFKbvbx.zUb5qT3nVGxrJ7EeG2TIdpSQUknnxn.',0,0,'TEACHER',0,NULL,'2026-12-22 14:17:37',1),
('native_device_1797949854670','Thiết bị Native staging','$2a$12$v0aJGax9pTThQF0sny8fTe3loOJ4xiTghmDYethbktGrA.05ddlha',0,0,'TEACHER',0,NULL,'2026-12-22 14:30:55',1),
('native_probe_1797900845811','Tài khoản kiểm thử Native','$2a$12$ZKcl3GFdL6RPQ9aA5WeZ4eJSsNVr3e6r1b3DDL0CZIFuCEUJOK/TK',0,0,'TEACHER',0,NULL,'2026-12-22 00:54:06',1),
('native_probe_1797902816600','Tài khoản kiểm thử Native','$2a$12$ZobBa9FTd1nbUnY1zpk.MehLczWis0SgivTHwU.rrjmg1o4a7tixO',0,0,'TEACHER',0,NULL,'2026-12-22 01:26:57',1),
('ph_nguyen_van_hai','Ông Nguyễn Văn Hải','$2a$12$8aXlJCjr2GEQjID4jJt..OahYohNFw2pHQrNffC4Q8IB4uW7RqaB6',1,0,'STUDENT',0,NULL,'2026-12-21 18:16:29',0),
('sign_board_4755fd0c142b','Ký fixture Checker 4755fd0c142b','$2a$12$E.Pp2PXqOfDc0da7J2y/KOgdxudoUL0srDORo.nOfALz0JHkYBZMi',0,0,'BOARD',0,NULL,'2026-12-22 13:34:35',1),
('sign_board_8d9d0b6a76f1','Ký fixture Checker 8d9d0b6a76f1','$2a$12$D5Eb0.2MG12VZzzLvVLbQecZdgrTRBFc04g5lzYN57lTrGxgnGmba',0,0,'BOARD',0,NULL,'2026-12-22 13:08:08',1),
('sign_board_e0cb2d8f1853','Ký fixture Checker e0cb2d8f1853','$2a$12$JIi6PufEpT.xuTXuBSqCcOZfPs5ockUjQw8gF3xRiT70V6JneQIoK',0,0,'BOARD',0,NULL,'2026-12-22 13:28:50',1),
('sign_student_4755fd0c142b','Ký fixture Learner 4755fd0c142b','$2a$12$LmunpWChXYlAb2Nl/f4KSeIilSb3PCeWDPZY62Igb70f6.OOXjn4G',0,0,'STUDENT',0,NULL,'2026-12-22 13:34:36',1),
('sign_student_8d9d0b6a76f1','Ký fixture Learner 8d9d0b6a76f1','$2a$12$1Dwtr6YybxUdHoXsPw8xIuuYtlMjQ4F/DTnR4/hIzls1HHjPW5HRm',0,0,'STUDENT',0,NULL,'2026-12-22 13:08:09',1),
('sign_student_e0cb2d8f1853','Ký fixture Learner e0cb2d8f1853','$2a$12$fk541Y0KfBAtm8tSELvERe/4gaXZIcIyCwrgvL5OPZGhb.pSbHTNK',0,0,'STUDENT',0,NULL,'2026-12-22 13:28:50',1),
('sign_teacher_4755fd0c142b','Ký fixture Maker 4755fd0c142b','$2a$12$ZzirCPfLbBnXiU9nqzjxeeNmbMWBBwaRTe3b5MpILF.DPupXri..i',0,0,'TEACHER',0,NULL,'2026-12-22 13:34:35',1),
('sign_teacher_8d9d0b6a76f1','Ký fixture Maker 8d9d0b6a76f1','$2a$12$q2eQPLnuQy9Q.zsDYSt/9uBb1RXEvYX082XSZkmtBIeVAjE2m/Rva',0,0,'TEACHER',0,NULL,'2026-12-22 13:08:08',1),
('sign_teacher_e0cb2d8f1853','Ký fixture Maker e0cb2d8f1853','$2a$12$caHv1DKPUdB5ZyYSI63mP.fy5N.kX13i3eQ9V7bLqIST5bBsIF1Qy',0,0,'TEACHER',0,NULL,'2026-12-22 13:28:49',1);
/*!40000 ALTER TABLE `accounts` ENABLE KEYS */;

--
-- Table structure for table `audit_events`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `actor` varchar(80) NOT NULL,
  `action` varchar(80) NOT NULL,
  `target` varchar(180) NOT NULL,
  `occurred_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `audit_events_actor_time` (`actor`,`occurred_at`)
) ENGINE=InnoDB AUTO_INCREMENT=735 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_events`
--

/*!40000 ALTER TABLE `audit_events` DISABLE KEYS */;
INSERT INTO `audit_events` VALUES
(1,'admin_root','ADMIN_LOGIN','session','2026-12-21 18:22:35'),
(2,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-21 18:22:35'),
(3,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-21 18:22:36'),
(4,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-21 18:22:36'),
(5,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-21 18:22:36'),
(6,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-21 18:22:36'),
(7,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-21 18:22:36'),
(8,'gv_kiem_pho_ht_01','GRADE_UPDATED','12A1:HS001','2026-12-21 18:22:36'),
(9,'gv_kiem_pho_ht_01','AI_CHAT_REQUEST','qwen3','2026-12-21 18:22:37'),
(10,'gv_kiem_pho_ht_01','AI_CHAT_COMPLETE','qwen3','2026-12-21 18:22:43'),
(11,'admin_root','LOGOUT','session','2026-12-21 18:22:43'),
(12,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-21 18:22:44'),
(13,'admin_root','ADMIN_LOGIN','session','2026-12-21 18:23:59'),
(14,'admin_root','LOGIN_FAILED','session','2026-12-21 18:23:59'),
(15,'admin_root','ADMIN_LOGIN','session','2026-12-21 18:24:00'),
(16,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-21 18:25:00'),
(17,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-21 18:25:00'),
(18,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-21 18:25:00'),
(19,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-21 18:25:01'),
(20,'admin_root','ADMIN_TOTP_ISSUED','gv_thinh_giang_01','2026-12-21 18:25:01'),
(21,'gv_thinh_giang_01','USER_LOGIN','session','2026-12-21 18:25:01'),
(22,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-21 18:25:01'),
(23,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-21 18:25:01'),
(24,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-21 18:25:01'),
(25,'gv_kiem_pho_ht_01','LOGIN_FAILED','session','2026-12-21 18:26:00'),
(26,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-21 18:26:00'),
(27,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-21 18:26:00'),
(28,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-21 18:26:00'),
(29,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-21 18:26:00'),
(30,'admin_root','LOGOUT','session','2026-12-21 18:26:01'),
(31,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-21 18:26:01'),
(32,'gv_thinh_giang_01','LOGOUT','session','2026-12-21 18:26:01'),
(33,'ph_nguyen_van_hai','LOGOUT','session','2026-12-21 18:26:01'),
(34,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-21 18:26:01'),
(35,'admin_root','ADMIN_LOGIN','session','2026-12-21 18:28:50'),
(36,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-21 18:29:39'),
(37,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-21 18:29:39'),
(38,'gv_kiem_pho_ht_01','GRADE_UPDATED','12A1:HS001','2026-12-21 18:30:26'),
(39,'gv_kiem_pho_ht_01','AI_CHAT_REQUEST','qwen3','2026-12-21 18:30:37'),
(40,'gv_kiem_pho_ht_01','AI_CHAT_COMPLETE','qwen3','2026-12-21 18:30:42'),
(41,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-21 18:31:36'),
(42,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-21 18:32:04'),
(43,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-21 18:32:05'),
(44,'ph_nguyen_van_hai','LOGOUT','session','2026-12-21 18:32:20'),
(45,'admin_root','LOGOUT','session','2026-12-21 18:32:21'),
(46,'system','LMS_SEED_CREATED','YR-2026','2026-12-22 00:29:11'),
(47,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:29:23'),
(48,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:29:23'),
(49,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:29:23'),
(50,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:29:23'),
(51,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:29:23'),
(52,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 00:29:23'),
(53,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 00:29:24'),
(54,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 00:29:24'),
(55,'hieu_truong_01','USER_LOGIN','session','2026-12-22 00:29:24'),
(56,'admin_root','LMS_CREATE_years','4111e0b5-77e7-406c-9604-e225f54b9c6d','2026-12-22 00:29:25'),
(57,'admin_root','LMS_CREATE_semesters','1bb4adc6-f881-441c-9142-9872e3c3f524','2026-12-22 00:29:25'),
(58,'admin_root','LMS_CREATE_subjects','6418c7f0-7668-49ac-aa45-87394e756637','2026-12-22 00:29:25'),
(59,'admin_root','LMS_CREATE_classes','T1797899365','2026-12-22 00:29:25'),
(60,'admin_root','LMS_STUDENT_CREATED','T1797899365','2026-12-22 00:29:25'),
(61,'admin_root','LMS_CREATE_enrolments','8a2887c1-fe4d-4dea-acba-7efed6b5d755','2026-12-22 00:29:25'),
(62,'admin_root','ACCOUNT_CREATED','fixed_test_1797899365','2026-12-22 00:29:25'),
(63,'admin_root','ACCOUNT_ACCESS_UPDATED','fixed_test_1797899365','2026-12-22 00:29:25'),
(64,'gv_kiem_pho_ht_01','LMS_CREATE_materials','a37c8448-8534-40d5-b0f1-411cbd6cd015','2026-12-22 00:29:25'),
(65,'gv_kiem_pho_ht_01','LMS_CREATE_assignments','69f57e45-7568-478d-a81b-2806424551f9','2026-12-22 00:29:26'),
(66,'hs_nguyen_an_12a1','LMS_CREATE_submissions','39bac010-44b0-4f20-a3f1-4b325842a5fc','2026-12-22 00:29:26'),
(67,'gv_kiem_pho_ht_01','LMS_UPDATE_submissions','39bac010-44b0-4f20-a3f1-4b325842a5fc','2026-12-22 00:29:26'),
(68,'ph_nguyen_van_hai','LMS_CREATE_leaves','84d5ca47-abae-4b6f-a500-cd078d3a0bcf','2026-12-22 00:29:26'),
(69,'gv_kiem_pho_ht_01','LMS_UPDATE_leaves','84d5ca47-abae-4b6f-a500-cd078d3a0bcf','2026-12-22 00:29:26'),
(70,'gv_kiem_pho_ht_01','LMS_CREATE_attendance','22a80bd4-768e-4f49-9d0e-47fe388d1332','2026-12-22 00:29:26'),
(71,'gv_kiem_pho_ht_01','LMS_CREATE_notices','3a3acb98-c538-46d0-bc17-96c9419021d7','2026-12-22 00:29:26'),
(72,'hs_nguyen_an_12a1','LMS_CREATE_messages','e0a7561d-d706-4faa-a5d8-f9a4570aa36a','2026-12-22 00:29:26'),
(73,'gv_kiem_pho_ht_01','LMS_UPDATE_messages','e0a7561d-d706-4faa-a5d8-f9a4570aa36a','2026-12-22 00:29:26'),
(74,'hieu_truong_01','LMS_CREATE_invoices','f9b56c08-35b3-4265-95a0-7db3f8c1589f','2026-12-22 00:29:26'),
(75,'ph_nguyen_van_hai','LMS_CREATE_payment-intents','5f21763f-c708-4918-aab6-79389c2b7faa','2026-12-22 00:29:26'),
(76,'hieu_truong_01','LMS_UPDATE_payment-intents','5f21763f-c708-4918-aab6-79389c2b7faa','2026-12-22 00:29:26'),
(77,'hieu_truong_01','LMS_INTERNAL_PAYMENT_CONFIRMED','f9b56c08-35b3-4265-95a0-7db3f8c1589f','2026-12-22 00:29:26'),
(78,'gv_kiem_pho_ht_01','LMS_CREATE_exemptions','e9906bf3-0e69-4161-8baf-80c33cf752db','2026-12-22 00:29:26'),
(79,'hieu_truong_01','LMS_UPDATE_exemptions','e9906bf3-0e69-4161-8baf-80c33cf752db','2026-12-22 00:29:26'),
(80,'hieu_truong_01','LMS_CREATE_timetable','358b02a8-2e7c-4b98-9753-84f2e1851742','2026-12-22 00:29:26'),
(81,'gv_kiem_pho_ht_01','LMS_UPDATE_grades','a3ba4623-024b-40b9-99ae-4a37e4daefdd','2026-12-22 00:29:26'),
(82,'hs_nguyen_an_12a1','AI_CHAT_REQUEST','qwen3','2026-12-22 00:29:27'),
(83,'hs_nguyen_an_12a1','AI_CHAT_COMPLETE','qwen3','2026-12-22 00:29:33'),
(84,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:29:33'),
(85,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 00:29:33'),
(86,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 00:29:33'),
(87,'hieu_truong_01','LOGOUT','session','2026-12-22 00:29:33'),
(88,'admin_root','LOGOUT','session','2026-12-22 00:29:33'),
(89,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:30:37'),
(90,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:30:37'),
(91,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:30:37'),
(92,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:30:37'),
(93,'admin_root','LOGOUT','session','2026-12-22 00:30:37'),
(94,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:32:12'),
(95,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 00:32:12'),
(96,'hieu_truong_01','USER_LOGIN','session','2026-12-22 00:32:12'),
(97,'hieu_truong_01','LOGOUT','session','2026-12-22 00:32:12'),
(98,'admin_root','LOGOUT','session','2026-12-22 00:32:12'),
(99,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:33:10'),
(100,'admin_root','LOGIN_FAILED','session','2026-12-22 00:33:11'),
(101,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:33:11'),
(102,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 00:34:00'),
(103,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:34:00'),
(104,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:34:00'),
(105,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 00:34:01'),
(106,'admin_root','ADMIN_TOTP_ISSUED','gv_thinh_giang_01','2026-12-22 00:34:01'),
(107,'gv_thinh_giang_01','USER_LOGIN','session','2026-12-22 00:34:01'),
(108,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 00:34:01'),
(109,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 00:34:01'),
(110,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:34:02'),
(111,'gv_kiem_pho_ht_01','LOGIN_FAILED','session','2026-12-22 00:35:00'),
(112,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:35:00'),
(113,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:35:00'),
(114,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:35:00'),
(115,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:35:00'),
(116,'admin_root','LOGOUT','session','2026-12-22 00:35:00'),
(117,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 00:35:01'),
(118,'gv_thinh_giang_01','LOGOUT','session','2026-12-22 00:35:01'),
(119,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 00:35:01'),
(120,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:35:01'),
(121,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:46:59'),
(122,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:46:59'),
(123,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:47:00'),
(124,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:47:00'),
(125,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:47:00'),
(126,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:47:00'),
(127,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 00:47:00'),
(128,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 00:47:01'),
(129,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 00:47:01'),
(130,'hieu_truong_01','USER_LOGIN','session','2026-12-22 00:47:01'),
(131,'admin_root','LMS_CREATE_years','38b2b0d6-3c5e-4798-b0ba-b69175cc8e67','2026-12-22 00:47:01'),
(132,'admin_root','LMS_CREATE_semesters','0440453d-56a6-45d1-b488-7cf4a3e6e382','2026-12-22 00:47:01'),
(133,'admin_root','LMS_CREATE_subjects','b3a335ff-23d1-4b34-99dc-8d61cd12d58d','2026-12-22 00:47:02'),
(134,'admin_root','LMS_CREATE_classes','T1797900421','2026-12-22 00:47:02'),
(135,'admin_root','LMS_STUDENT_CREATED','T1797900421','2026-12-22 00:47:02'),
(136,'admin_root','LMS_CREATE_enrolments','25e0551d-5606-414f-b26c-739bd1085d36','2026-12-22 00:47:02'),
(137,'admin_root','ACCOUNT_CREATED','fixed_test_1797900421','2026-12-22 00:47:02'),
(138,'admin_root','ACCOUNT_ACCESS_UPDATED','fixed_test_1797900421','2026-12-22 00:47:02'),
(139,'gv_kiem_pho_ht_01','LMS_CREATE_materials','18be4503-7390-464f-961d-13ed142b0f94','2026-12-22 00:47:02'),
(140,'gv_kiem_pho_ht_01','LMS_CREATE_assignments','aa43ac1f-885a-4668-a841-3bc0de34e513','2026-12-22 00:47:02'),
(141,'hs_nguyen_an_12a1','LMS_CREATE_submissions','fcf25ae1-f21f-49f7-bcf6-3dabbae69bb9','2026-12-22 00:47:02'),
(142,'gv_kiem_pho_ht_01','LMS_UPDATE_submissions','fcf25ae1-f21f-49f7-bcf6-3dabbae69bb9','2026-12-22 00:47:03'),
(143,'ph_nguyen_van_hai','LMS_CREATE_leaves','6ea56f5f-e38b-4d4e-be0d-93dc0d46873a','2026-12-22 00:47:03'),
(144,'gv_kiem_pho_ht_01','LMS_UPDATE_leaves','6ea56f5f-e38b-4d4e-be0d-93dc0d46873a','2026-12-22 00:47:03'),
(145,'gv_kiem_pho_ht_01','LMS_CREATE_attendance','9a0ac268-19ac-4d02-ac23-b1782ef21091','2026-12-22 00:47:03'),
(146,'gv_kiem_pho_ht_01','LMS_CREATE_notices','cdc7ebee-5fb5-46f4-8c57-6d7d69916ad7','2026-12-22 00:47:03'),
(147,'hs_nguyen_an_12a1','LMS_CREATE_messages','d719238c-ca0b-4b18-bc22-5acbf6cafe9f','2026-12-22 00:47:03'),
(148,'gv_kiem_pho_ht_01','LMS_UPDATE_messages','d719238c-ca0b-4b18-bc22-5acbf6cafe9f','2026-12-22 00:47:03'),
(149,'hieu_truong_01','LMS_CREATE_invoices','90245274-74f5-49cf-aadf-51b0e8ddd331','2026-12-22 00:47:03'),
(150,'ph_nguyen_van_hai','LMS_CREATE_payment-intents','163e67f5-cd10-4b2f-b9c9-bffaf063458d','2026-12-22 00:47:03'),
(151,'hieu_truong_01','LMS_UPDATE_payment-intents','163e67f5-cd10-4b2f-b9c9-bffaf063458d','2026-12-22 00:47:03'),
(152,'hieu_truong_01','LMS_INTERNAL_PAYMENT_CONFIRMED','90245274-74f5-49cf-aadf-51b0e8ddd331','2026-12-22 00:47:03'),
(153,'gv_kiem_pho_ht_01','LMS_CREATE_exemptions','fd69ef3e-52b6-42e9-8469-6467aa02c3d7','2026-12-22 00:47:03'),
(154,'hieu_truong_01','LMS_UPDATE_exemptions','fd69ef3e-52b6-42e9-8469-6467aa02c3d7','2026-12-22 00:47:03'),
(155,'hieu_truong_01','LMS_CREATE_timetable','03ffc29a-2c0a-4c09-9ff3-ea4b0722639f','2026-12-22 00:47:03'),
(156,'gv_kiem_pho_ht_01','LMS_UPDATE_grades','a3ba4623-024b-40b9-99ae-4a37e4daefdd','2026-12-22 00:47:03'),
(157,'hs_nguyen_an_12a1','AI_CHAT_REQUEST','qwen3','2026-12-22 00:47:04'),
(158,'hs_nguyen_an_12a1','AI_CHAT_COMPLETE','qwen3','2026-12-22 00:47:08'),
(159,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:47:08'),
(160,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 00:47:08'),
(161,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 00:47:08'),
(162,'hieu_truong_01','LOGOUT','session','2026-12-22 00:47:08'),
(163,'admin_root','LOGOUT','session','2026-12-22 00:47:08'),
(164,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:48:18'),
(165,'admin_root','ACCOUNT_CREATED','history_test_1797900497','2026-12-22 00:48:18'),
(166,'admin_root','ADMIN_TOTP_ISSUED','history_test_1797900497','2026-12-22 00:48:18'),
(167,'history_test_1797900497','USER_LOGIN','session','2026-12-22 00:48:18'),
(168,'history_test_1797900497','LOGOUT','session','2026-12-22 00:48:18'),
(169,'admin_root','LOGOUT','session','2026-12-22 00:48:18'),
(170,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:48:19'),
(171,'admin_root','LOGIN_FAILED','session','2026-12-22 00:48:19'),
(172,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:48:20'),
(173,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 00:49:00'),
(174,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:49:00'),
(175,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:49:00'),
(176,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 00:49:01'),
(177,'admin_root','ADMIN_TOTP_ISSUED','gv_thinh_giang_01','2026-12-22 00:49:01'),
(178,'gv_thinh_giang_01','USER_LOGIN','session','2026-12-22 00:49:01'),
(179,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 00:49:01'),
(180,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 00:49:01'),
(181,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:49:01'),
(182,'gv_kiem_pho_ht_01','LOGIN_FAILED','session','2026-12-22 00:50:00'),
(183,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:50:00'),
(184,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:50:00'),
(185,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 00:50:00'),
(186,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 00:50:01'),
(187,'admin_root','LOGOUT','session','2026-12-22 00:50:01'),
(188,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 00:50:01'),
(189,'gv_thinh_giang_01','LOGOUT','session','2026-12-22 00:50:01'),
(190,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 00:50:01'),
(191,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:50:01'),
(192,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:51:04'),
(193,'admin_root','LMS_CREATE_years','355aa92a-99b8-4858-9bb0-7a4067d63198','2026-12-22 00:51:04'),
(194,'admin_root','LMS_CREATE_semesters','fd339536-edf3-4b59-b440-ae50fd46ff10','2026-12-22 00:51:04'),
(195,'admin_root','LMS_CREATE_subjects','79af579a-c9c8-4028-97a9-89fb29c5ce5e','2026-12-22 00:51:04'),
(196,'admin_root','LMS_CREATE_classes','FL1797900663691735','2026-12-22 00:51:04'),
(197,'admin_root','LMS_STUDENT_CREATED','FS1797900663691735','2026-12-22 00:51:04'),
(198,'admin_root','ACCOUNT_CREATED','fl_1797900663691735_t','2026-12-22 00:51:04'),
(199,'admin_root','ACCOUNT_CREATED','fl_1797900663691735_b','2026-12-22 00:51:04'),
(200,'admin_root','ACCOUNT_CREATED','fl_1797900663691735_s','2026-12-22 00:51:05'),
(201,'admin_root','ACCOUNT_CREATED','fl_1797900663691735_p','2026-12-22 00:51:05'),
(202,'admin_root','LMS_CREATE_enrolments','57229c78-5ec5-43af-804c-9a0137d1b4a7','2026-12-22 00:51:05'),
(203,'admin_root','LMS_CREATE_teacher-assignments','ef9f065f-af29-4f0e-9288-2ccef5927354','2026-12-22 00:51:05'),
(204,'admin_root','ADMIN_TOTP_ISSUED','fl_1797900663691735_t','2026-12-22 00:51:05'),
(205,'fl_1797900663691735_t','USER_LOGIN','session','2026-12-22 00:51:05'),
(206,'admin_root','ADMIN_TOTP_ISSUED','fl_1797900663691735_b','2026-12-22 00:51:05'),
(207,'fl_1797900663691735_b','USER_LOGIN','session','2026-12-22 00:51:05'),
(208,'admin_root','ADMIN_TOTP_ISSUED','fl_1797900663691735_s','2026-12-22 00:51:05'),
(209,'fl_1797900663691735_s','USER_LOGIN','session','2026-12-22 00:51:06'),
(210,'admin_root','ADMIN_TOTP_ISSUED','fl_1797900663691735_p','2026-12-22 00:51:06'),
(211,'fl_1797900663691735_p','USER_LOGIN','session','2026-12-22 00:51:06'),
(212,'fl_1797900663691735_t','LMS_CREATE_grade-sheets','ccb126e0-859c-4409-94fc-020ff97ca205','2026-12-22 00:51:06'),
(213,'fl_1797900663691735_t','LMS_CREATE_grades','cababa75-607b-485a-8a42-d9c127b163ec','2026-12-22 00:51:06'),
(214,'fl_1797900663691735_t','LMS_UPDATE_grades','cababa75-607b-485a-8a42-d9c127b163ec','2026-12-22 00:51:06'),
(215,'fl_1797900663691735_t','LMS_CREATE_attendance','c05498c3-2dc5-4e0b-9407-5b84765e2bdf','2026-12-22 00:51:06'),
(216,'fl_1797900663691735_t','LMS_CREATE_materials','f6909556-9092-4fba-a515-b401f00fae1b','2026-12-22 00:51:06'),
(217,'fl_1797900663691735_t','LMS_CREATE_assignments','4cc67de9-dfae-4b79-a80c-ae167b43f75e','2026-12-22 00:51:06'),
(218,'fl_1797900663691735_s','LMS_CREATE_submissions','75456585-2f60-4647-b508-70bc079ecc0e','2026-12-22 00:51:06'),
(219,'fl_1797900663691735_t','LMS_UPDATE_submissions','75456585-2f60-4647-b508-70bc079ecc0e','2026-12-22 00:51:06'),
(220,'fl_1797900663691735_p','LMS_CREATE_leaves','c9d1cf49-8873-4341-8060-ed4f1dc2fbca','2026-12-22 00:51:06'),
(221,'fl_1797900663691735_t','LMS_UPDATE_leaves','c9d1cf49-8873-4341-8060-ed4f1dc2fbca','2026-12-22 00:51:06'),
(222,'fl_1797900663691735_t','LMS_CREATE_exemptions','690e92ca-e3cc-4a60-9daf-1b4712027f4d','2026-12-22 00:51:06'),
(223,'fl_1797900663691735_b','LMS_UPDATE_exemptions','690e92ca-e3cc-4a60-9daf-1b4712027f4d','2026-12-22 00:51:06'),
(224,'fl_1797900663691735_b','LMS_CREATE_invoices','e41ae124-f46b-434a-858b-6bccd12a2792','2026-12-22 00:51:06'),
(225,'fl_1797900663691735_p','LMS_CREATE_payment-intents','3e246de4-2308-4d26-96c1-b3004f777c96','2026-12-22 00:51:06'),
(226,'fl_1797900663691735_b','LMS_UPDATE_payment-intents','3e246de4-2308-4d26-96c1-b3004f777c96','2026-12-22 00:51:06'),
(227,'fl_1797900663691735_b','LMS_INTERNAL_PAYMENT_CONFIRMED','e41ae124-f46b-434a-858b-6bccd12a2792','2026-12-22 00:51:06'),
(228,'fl_1797900663691735_t','LMS_CREATE_notices','5a0f960d-8729-4a05-bfd0-a105b560a81a','2026-12-22 00:51:06'),
(229,'fl_1797900663691735_s','LMS_CREATE_messages','b7726bd2-7627-494a-8309-67ef1820f703','2026-12-22 00:51:06'),
(230,'fl_1797900663691735_t','LMS_UPDATE_messages','b7726bd2-7627-494a-8309-67ef1820f703','2026-12-22 00:51:06'),
(231,'fl_1797900663691735_b','LMS_CREATE_timetable','693467d4-0392-4928-95ff-451c5340001b','2026-12-22 00:51:06'),
(232,'admin_root','LOGOUT','session','2026-12-22 00:51:06'),
(233,'fl_1797900663691735_t','LOGOUT','session','2026-12-22 00:51:06'),
(234,'fl_1797900663691735_b','LOGOUT','session','2026-12-22 00:51:06'),
(235,'fl_1797900663691735_s','LOGOUT','session','2026-12-22 00:51:06'),
(236,'fl_1797900663691735_p','LOGOUT','session','2026-12-22 00:51:06'),
(237,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:51:08'),
(238,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 00:51:08'),
(239,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 00:51:08'),
(240,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 00:51:08'),
(241,'admin_root','LOGOUT','session','2026-12-22 00:51:08'),
(242,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:54:04'),
(243,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 00:54:04'),
(244,'hieu_truong_01','USER_LOGIN','session','2026-12-22 00:54:05'),
(245,'hieu_truong_01','LOGOUT','session','2026-12-22 00:54:05'),
(246,'admin_root','LOGOUT','session','2026-12-22 00:54:05'),
(247,'admin_root','ADMIN_LOGIN','session','2026-12-22 00:54:06'),
(248,'admin_root','LMS_CREATE_years','06b08750-3184-4f48-a224-cba5d0119b1e','2026-12-22 00:54:06'),
(249,'admin_root','LMS_UPDATE_years','06b08750-3184-4f48-a224-cba5d0119b1e','2026-12-22 00:54:06'),
(250,'admin_root','LMS_CREATE_subjects','bd5fb665-0276-41db-ad67-3c91e8f307d3','2026-12-22 00:54:06'),
(251,'admin_root','LMS_UPDATE_subjects','bd5fb665-0276-41db-ad67-3c91e8f307d3','2026-12-22 00:54:06'),
(252,'admin_root','LMS_CREATE_classes','NATIVE_1797900845811','2026-12-22 00:54:06'),
(253,'admin_root','ACCOUNT_CREATED','native_probe_1797900845811','2026-12-22 00:54:06'),
(254,'admin_root','ACCOUNT_ACCESS_UPDATED','native_probe_1797900845811','2026-12-22 00:54:06'),
(255,'admin_root','LOGOUT','session','2026-12-22 00:54:06'),
(256,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:14:25'),
(257,'admin_root','ACCOUNT_CREATED','case_test_1797902064','2026-12-22 01:14:25'),
(258,'admin_root','LMS_CREATE_subjects','3f628d50-684b-4ee6-b834-0b25c4480431','2026-12-22 01:14:25'),
(259,'admin_root','LMS_CREATE_teacher-assignments','99df0076-29c1-4d67-afcf-a3794d74b049','2026-12-22 01:14:25'),
(260,'admin_root','ADMIN_TOTP_ISSUED','case_test_1797902064','2026-12-22 01:14:25'),
(261,'case_test_1797902064','USER_LOGIN','session','2026-12-22 01:14:26'),
(262,'case_test_1797902064','LMS_CREATE_grade-sheets','4ff672ae-0bf1-44a0-88d3-a5d041facd2a','2026-12-22 01:14:26'),
(263,'case_test_1797902064','LMS_CREATE_grades','c7967de2-c1f3-4539-9d65-3863a6d86d9b','2026-12-22 01:14:26'),
(264,'case_test_1797902064','LMS_CREATE_exemptions','74ee00b3-9c86-45e5-b691-d897cac1ceee','2026-12-22 01:14:26'),
(265,'case_test_1797902064','LMS_CREATE_messages','962eeb97-85fb-404f-8aa9-d0b75359cc53','2026-12-22 01:14:26'),
(266,'case_test_1797902064','LMS_UPDATE_messages','962eeb97-85fb-404f-8aa9-d0b75359cc53','2026-12-22 01:14:26'),
(267,'case_test_1797902064','LMS_CREATE_timetable','01ad7111-4c06-43b2-85b6-3ebfde4c567e','2026-12-22 01:14:26'),
(268,'admin_root','ACCOUNT_ACCESS_UPDATED','case_test_1797902064','2026-12-22 01:14:26'),
(269,'admin_root','LOGOUT','session','2026-12-22 01:14:26'),
(270,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:14:27'),
(271,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 01:14:27'),
(272,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 01:14:27'),
(273,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 01:14:27'),
(274,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 01:14:28'),
(275,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 01:14:28'),
(276,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 01:14:28'),
(277,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 01:14:28'),
(278,'hieu_truong_01','USER_LOGIN','session','2026-12-22 01:14:28'),
(279,'admin_root','LMS_CREATE_years','71ce8588-81ba-4244-a45a-10ce1ac8a55a','2026-12-22 01:14:29'),
(280,'admin_root','LMS_CREATE_semesters','02b30801-0da8-4b23-ba97-8f3cd3b61ac2','2026-12-22 01:14:29'),
(281,'admin_root','LMS_CREATE_subjects','f20f6cfc-d08d-48bb-a8eb-07aa6948fc64','2026-12-22 01:14:29'),
(282,'admin_root','LMS_CREATE_classes','T1797902069','2026-12-22 01:14:29'),
(283,'admin_root','LMS_STUDENT_CREATED','T1797902069','2026-12-22 01:14:29'),
(284,'admin_root','LMS_CREATE_enrolments','cfd2390a-bbcc-4e3c-8f36-2123e780ddc3','2026-12-22 01:14:29'),
(285,'admin_root','ACCOUNT_CREATED','fixed_test_1797902069','2026-12-22 01:14:29'),
(286,'admin_root','ACCOUNT_ACCESS_UPDATED','fixed_test_1797902069','2026-12-22 01:14:29'),
(287,'gv_kiem_pho_ht_01','LMS_CREATE_materials','bb006dd7-a5f0-431c-9375-f64d98819efa','2026-12-22 01:14:29'),
(288,'gv_kiem_pho_ht_01','LMS_CREATE_assignments','ba9b868a-ff7d-491a-9059-81fec02d478a','2026-12-22 01:14:30'),
(289,'hs_nguyen_an_12a1','LMS_CREATE_submissions','d56f4c20-a24e-4ea0-9f04-36dde4268372','2026-12-22 01:14:30'),
(290,'gv_kiem_pho_ht_01','LMS_UPDATE_submissions','d56f4c20-a24e-4ea0-9f04-36dde4268372','2026-12-22 01:14:30'),
(291,'ph_nguyen_van_hai','LMS_CREATE_leaves','940cea80-1b13-4314-993f-65d21d0b0a0d','2026-12-22 01:14:30'),
(292,'gv_kiem_pho_ht_01','LMS_UPDATE_leaves','940cea80-1b13-4314-993f-65d21d0b0a0d','2026-12-22 01:14:30'),
(293,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 01:14:30'),
(294,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 01:14:30'),
(295,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 01:14:30'),
(296,'hieu_truong_01','LOGOUT','session','2026-12-22 01:14:30'),
(297,'admin_root','LOGOUT','session','2026-12-22 01:14:30'),
(298,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:15:38'),
(299,'admin_root','LOGOUT','session','2026-12-22 01:15:39'),
(300,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:22:23'),
(301,'admin_root','ACCOUNT_CREATED','case_test_1797902542','2026-12-22 01:22:23'),
(302,'admin_root','LMS_CREATE_subjects','4968843f-6c08-449d-84db-203f49e7243d','2026-12-22 01:22:23'),
(303,'admin_root','LMS_CREATE_teacher-assignments','601010aa-740b-4718-86ab-346f8ccda376','2026-12-22 01:22:23'),
(304,'admin_root','ADMIN_TOTP_ISSUED','case_test_1797902542','2026-12-22 01:22:23'),
(305,'case_test_1797902542','USER_LOGIN','session','2026-12-22 01:22:24'),
(306,'case_test_1797902542','LMS_CREATE_grade-sheets','2ede1937-1cfb-4e04-a485-987fff22452c','2026-12-22 01:22:24'),
(307,'case_test_1797902542','LMS_CREATE_grades','b0256fcd-e40e-4b7e-a4ee-f7b119a96f9d','2026-12-22 01:22:24'),
(308,'case_test_1797902542','LMS_CREATE_exemptions','3f19dfbe-3674-45fb-b284-76cccae36fc3','2026-12-22 01:22:24'),
(309,'case_test_1797902542','LMS_CREATE_messages','4a9eb214-2f5e-4a4d-b987-371c467fdb17','2026-12-22 01:22:24'),
(310,'case_test_1797902542','LMS_UPDATE_messages','4a9eb214-2f5e-4a4d-b987-371c467fdb17','2026-12-22 01:22:24'),
(311,'case_test_1797902542','LMS_CREATE_timetable','dca3bce6-1a96-44d7-b9fe-9ce125ab60c4','2026-12-22 01:22:24'),
(312,'admin_root','ACCOUNT_ACCESS_UPDATED','case_test_1797902542','2026-12-22 01:22:24'),
(313,'admin_root','LOGOUT','session','2026-12-22 01:22:24'),
(314,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:22:25'),
(315,'admin_root','LMS_CREATE_years','14a32772-0c0e-4914-a143-41c9e28cc556','2026-12-22 01:22:25'),
(316,'admin_root','LMS_CREATE_semesters','989962c3-78ce-4216-9609-1a62c3681dd1','2026-12-22 01:22:25'),
(317,'admin_root','LMS_UPDATE_semesters','989962c3-78ce-4216-9609-1a62c3681dd1','2026-12-22 01:22:25'),
(318,'admin_root','LOGOUT','session','2026-12-22 01:22:25'),
(319,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:22:26'),
(320,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 01:22:26'),
(321,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 01:22:26'),
(322,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 01:22:26'),
(323,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 01:22:26'),
(324,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 01:22:26'),
(325,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 01:22:27'),
(326,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 01:22:27'),
(327,'hieu_truong_01','USER_LOGIN','session','2026-12-22 01:22:27'),
(328,'admin_root','LMS_CREATE_years','6f86f587-ff45-4307-96b3-4fff160fa092','2026-12-22 01:22:27'),
(329,'admin_root','LMS_CREATE_semesters','0348c45b-0ced-4a34-84aa-93b9d2bba4f5','2026-12-22 01:22:27'),
(330,'admin_root','LMS_CREATE_subjects','7b9336b0-52b8-465b-a982-5cd38b66114d','2026-12-22 01:22:27'),
(331,'admin_root','LMS_CREATE_classes','T1797902547','2026-12-22 01:22:27'),
(332,'admin_root','LMS_STUDENT_CREATED','T1797902547','2026-12-22 01:22:28'),
(333,'admin_root','LMS_CREATE_enrolments','11e8d0ea-71d7-47d9-9de0-1fd181c27292','2026-12-22 01:22:28'),
(334,'admin_root','ACCOUNT_CREATED','fixed_test_1797902547','2026-12-22 01:22:28'),
(335,'admin_root','ACCOUNT_ACCESS_UPDATED','fixed_test_1797902547','2026-12-22 01:22:28'),
(336,'gv_kiem_pho_ht_01','LMS_CREATE_materials','29ce3b2b-9ef2-4e48-ac09-40f2c9c34914','2026-12-22 01:22:28'),
(337,'gv_kiem_pho_ht_01','LMS_CREATE_assignments','9cf5728a-37a9-4fee-9d53-32064e94e56c','2026-12-22 01:22:28'),
(338,'hs_nguyen_an_12a1','LMS_CREATE_submissions','b9363e2f-2394-4a2a-829a-6ff6635db61f','2026-12-22 01:22:28'),
(339,'gv_kiem_pho_ht_01','LMS_UPDATE_submissions','b9363e2f-2394-4a2a-829a-6ff6635db61f','2026-12-22 01:22:28'),
(340,'ph_nguyen_van_hai','LMS_CREATE_leaves','0892939e-e829-4229-be99-c5515711f77a','2026-12-22 01:22:28'),
(341,'gv_kiem_pho_ht_01','LMS_UPDATE_leaves','0892939e-e829-4229-be99-c5515711f77a','2026-12-22 01:22:28'),
(342,'gv_kiem_pho_ht_01','LMS_CREATE_attendance','6a7f329a-8d30-4589-ab94-a461938beda4','2026-12-22 01:22:29'),
(343,'gv_kiem_pho_ht_01','LMS_CREATE_notices','85fcf132-6335-4cb5-a145-4da1205d330c','2026-12-22 01:22:29'),
(344,'hs_nguyen_an_12a1','LMS_CREATE_messages','2128ded9-c338-43ea-bc15-b364d7318ddb','2026-12-22 01:22:29'),
(345,'gv_kiem_pho_ht_01','LMS_UPDATE_messages','2128ded9-c338-43ea-bc15-b364d7318ddb','2026-12-22 01:22:29'),
(346,'hieu_truong_01','LMS_CREATE_invoices','e36284bf-eec4-4e3a-82a5-575dca9714c4','2026-12-22 01:22:29'),
(347,'ph_nguyen_van_hai','LMS_CREATE_payment-intents','cfc6d214-0541-4874-961d-6d7ec0c6377f','2026-12-22 01:22:29'),
(348,'hieu_truong_01','LMS_UPDATE_payment-intents','cfc6d214-0541-4874-961d-6d7ec0c6377f','2026-12-22 01:22:29'),
(349,'hieu_truong_01','LMS_INTERNAL_PAYMENT_CONFIRMED','e36284bf-eec4-4e3a-82a5-575dca9714c4','2026-12-22 01:22:29'),
(350,'gv_kiem_pho_ht_01','LMS_CREATE_exemptions','c08b59b6-0a06-44c0-bd53-0c5fac1a10fd','2026-12-22 01:22:29'),
(351,'hieu_truong_01','LMS_UPDATE_exemptions','c08b59b6-0a06-44c0-bd53-0c5fac1a10fd','2026-12-22 01:22:29'),
(352,'hieu_truong_01','LMS_CREATE_timetable','3734a2b9-3a70-4c39-a570-cd1b4f12ae9f','2026-12-22 01:22:29'),
(353,'gv_kiem_pho_ht_01','LMS_UPDATE_grades','a3ba4623-024b-40b9-99ae-4a37e4daefdd','2026-12-22 01:22:29'),
(354,'hs_nguyen_an_12a1','AI_CHAT_REQUEST','qwen3','2026-12-22 01:22:29'),
(355,'hs_nguyen_an_12a1','AI_CHAT_COMPLETE','qwen3','2026-12-22 01:22:35'),
(356,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 01:22:36'),
(357,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 01:22:36'),
(358,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 01:22:36'),
(359,'hieu_truong_01','LOGOUT','session','2026-12-22 01:22:36'),
(360,'admin_root','LOGOUT','session','2026-12-22 01:22:36'),
(361,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:24:27'),
(362,'admin_root','ADMIN_TOTP_ISSUED','hieu_truong_01','2026-12-22 01:24:27'),
(363,'hieu_truong_01','USER_LOGIN','session','2026-12-22 01:24:27'),
(364,'hieu_truong_01','LOGOUT','session','2026-12-22 01:24:27'),
(365,'admin_root','LOGOUT','session','2026-12-22 01:24:27'),
(366,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:25:29'),
(367,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 01:25:29'),
(368,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 01:25:30'),
(369,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 01:25:30'),
(370,'admin_root','LOGOUT','session','2026-12-22 01:25:30'),
(371,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:26:57'),
(372,'admin_root','LMS_CREATE_years','e87c6143-054b-4a9c-88d1-3b55c44e4603','2026-12-22 01:26:57'),
(373,'admin_root','LMS_UPDATE_years','e87c6143-054b-4a9c-88d1-3b55c44e4603','2026-12-22 01:26:57'),
(374,'admin_root','LMS_CREATE_subjects','eb976cd4-3a21-4193-bd4b-447ef6c49b37','2026-12-22 01:26:57'),
(375,'admin_root','LMS_UPDATE_subjects','eb976cd4-3a21-4193-bd4b-447ef6c49b37','2026-12-22 01:26:57'),
(376,'admin_root','LMS_CREATE_classes','NATIVE_1797902816600','2026-12-22 01:26:57'),
(377,'admin_root','ACCOUNT_CREATED','native_probe_1797902816600','2026-12-22 01:26:57'),
(378,'admin_root','ACCOUNT_ACCESS_UPDATED','native_probe_1797902816600','2026-12-22 01:26:57'),
(379,'admin_root','LOGOUT','session','2026-12-22 01:26:57'),
(380,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:28:02'),
(381,'admin_root','LMS_CREATE_years','7b522715-28aa-40c9-88ac-0a535e4c3eda','2026-12-22 01:28:02'),
(382,'admin_root','LMS_CREATE_semesters','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','2026-12-22 01:28:02'),
(383,'admin_root','LMS_CREATE_subjects','b1797774-6f21-4918-8bf5-aa32c181194e','2026-12-22 01:28:02'),
(384,'admin_root','LMS_CREATE_classes','FL1797902882076161','2026-12-22 01:28:02'),
(385,'admin_root','LMS_STUDENT_CREATED','FS1797902882076161','2026-12-22 01:28:02'),
(386,'admin_root','ACCOUNT_CREATED','fl_1797902882076161_t','2026-12-22 01:28:02'),
(387,'admin_root','ACCOUNT_CREATED','fl_1797902882076161_b','2026-12-22 01:28:03'),
(388,'admin_root','ACCOUNT_CREATED','fl_1797902882076161_s','2026-12-22 01:28:03'),
(389,'admin_root','ACCOUNT_CREATED','fl_1797902882076161_p','2026-12-22 01:28:03'),
(390,'admin_root','LMS_CREATE_enrolments','a245ba1e-3c43-48bc-ac41-b8a544095a22','2026-12-22 01:28:03'),
(391,'admin_root','LMS_CREATE_teacher-assignments','85569c8c-8f1b-4018-82ee-885c2b30f341','2026-12-22 01:28:03'),
(392,'admin_root','ADMIN_TOTP_ISSUED','fl_1797902882076161_t','2026-12-22 01:28:03'),
(393,'fl_1797902882076161_t','USER_LOGIN','session','2026-12-22 01:28:03'),
(394,'admin_root','ADMIN_TOTP_ISSUED','fl_1797902882076161_b','2026-12-22 01:28:03'),
(395,'fl_1797902882076161_b','USER_LOGIN','session','2026-12-22 01:28:04'),
(396,'admin_root','ADMIN_TOTP_ISSUED','fl_1797902882076161_s','2026-12-22 01:28:04'),
(397,'fl_1797902882076161_s','USER_LOGIN','session','2026-12-22 01:28:04'),
(398,'admin_root','ADMIN_TOTP_ISSUED','fl_1797902882076161_p','2026-12-22 01:28:04'),
(399,'fl_1797902882076161_p','USER_LOGIN','session','2026-12-22 01:28:04'),
(400,'fl_1797902882076161_t','LMS_CREATE_grade-sheets','b58ed637-f761-4d0f-8f41-9e339dcdbd46','2026-12-22 01:28:04'),
(401,'fl_1797902882076161_t','LMS_CREATE_grades','874fbc7d-12cc-40c6-8154-84e1ecb73024','2026-12-22 01:28:04'),
(402,'fl_1797902882076161_t','LMS_UPDATE_grades','874fbc7d-12cc-40c6-8154-84e1ecb73024','2026-12-22 01:28:04'),
(403,'fl_1797902882076161_t','LMS_CREATE_attendance','f38e1a92-af52-4b63-ae8b-09685b6378e8','2026-12-22 01:28:04'),
(404,'fl_1797902882076161_t','LMS_CREATE_materials','9247bd05-b09b-4c46-955e-9774509a5238','2026-12-22 01:28:04'),
(405,'fl_1797902882076161_t','LMS_CREATE_assignments','0249e757-e03f-47c3-847a-b96269aacd18','2026-12-22 01:28:04'),
(406,'fl_1797902882076161_s','LMS_CREATE_submissions','71ffef2f-e213-452f-98e0-fd60dea481f5','2026-12-22 01:28:04'),
(407,'fl_1797902882076161_t','LMS_UPDATE_submissions','71ffef2f-e213-452f-98e0-fd60dea481f5','2026-12-22 01:28:04'),
(408,'fl_1797902882076161_p','LMS_CREATE_leaves','28af4706-62c5-41fc-9cd6-3dd678206b0f','2026-12-22 01:28:04'),
(409,'fl_1797902882076161_t','LMS_UPDATE_leaves','28af4706-62c5-41fc-9cd6-3dd678206b0f','2026-12-22 01:28:04'),
(410,'fl_1797902882076161_t','LMS_CREATE_exemptions','636d9525-86ee-458a-bb83-e49c79a3371e','2026-12-22 01:28:04'),
(411,'fl_1797902882076161_b','LMS_UPDATE_exemptions','636d9525-86ee-458a-bb83-e49c79a3371e','2026-12-22 01:28:04'),
(412,'fl_1797902882076161_b','LMS_CREATE_invoices','1dc43385-8794-44a2-b4b6-3a18005d6ce4','2026-12-22 01:28:04'),
(413,'fl_1797902882076161_p','LMS_CREATE_payment-intents','09624915-5d35-43ef-aa7f-d1fa9d912163','2026-12-22 01:28:04'),
(414,'fl_1797902882076161_b','LMS_UPDATE_payment-intents','09624915-5d35-43ef-aa7f-d1fa9d912163','2026-12-22 01:28:04'),
(415,'fl_1797902882076161_b','LMS_INTERNAL_PAYMENT_CONFIRMED','1dc43385-8794-44a2-b4b6-3a18005d6ce4','2026-12-22 01:28:04'),
(416,'fl_1797902882076161_t','LMS_CREATE_notices','0d678313-510b-4e92-a7a0-4d6c7a498ebb','2026-12-22 01:28:04'),
(417,'fl_1797902882076161_s','LMS_CREATE_messages','97eebcc6-ffa6-4fab-8b0e-4b14c954b4a8','2026-12-22 01:28:04'),
(418,'fl_1797902882076161_t','LMS_UPDATE_messages','97eebcc6-ffa6-4fab-8b0e-4b14c954b4a8','2026-12-22 01:28:04'),
(419,'fl_1797902882076161_b','LMS_CREATE_timetable','7903336d-8433-4147-a729-e94c4a3cf723','2026-12-22 01:28:04'),
(420,'admin_root','LOGOUT','session','2026-12-22 01:28:05'),
(421,'fl_1797902882076161_t','LOGOUT','session','2026-12-22 01:28:05'),
(422,'fl_1797902882076161_b','LOGOUT','session','2026-12-22 01:28:05'),
(423,'fl_1797902882076161_s','LOGOUT','session','2026-12-22 01:28:05'),
(424,'fl_1797902882076161_p','LOGOUT','session','2026-12-22 01:28:05'),
(425,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:28:29'),
(426,'admin_root','LOGIN_FAILED','session','2026-12-22 01:28:30'),
(427,'admin_root','ADMIN_LOGIN','session','2026-12-22 01:28:30'),
(428,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 01:29:00'),
(429,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 01:29:00'),
(430,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 01:29:00'),
(431,'hs_nguyen_an_12a1','LOGIN_FAILED','session','2026-12-22 01:29:01'),
(432,'admin_root','ADMIN_TOTP_ISSUED','gv_thinh_giang_01','2026-12-22 01:29:01'),
(433,'gv_thinh_giang_01','USER_LOGIN','session','2026-12-22 01:29:01'),
(434,'admin_root','ADMIN_TOTP_ISSUED','ph_nguyen_van_hai','2026-12-22 01:29:01'),
(435,'ph_nguyen_van_hai','USER_LOGIN','session','2026-12-22 01:29:01'),
(436,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 01:29:01'),
(437,'gv_kiem_pho_ht_01','LOGIN_FAILED','session','2026-12-22 01:30:00'),
(438,'admin_root','ADMIN_TOTP_ISSUED','gv_kiem_pho_ht_01','2026-12-22 01:30:00'),
(439,'gv_kiem_pho_ht_01','USER_LOGIN','session','2026-12-22 01:30:00'),
(440,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 01:30:00'),
(441,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 01:30:00'),
(442,'admin_root','LOGOUT','session','2026-12-22 01:30:00'),
(443,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 01:30:00'),
(444,'gv_thinh_giang_01','LOGOUT','session','2026-12-22 01:30:00'),
(445,'ph_nguyen_van_hai','LOGOUT','session','2026-12-22 01:30:00'),
(446,'gv_kiem_pho_ht_01','LOGOUT','session','2026-12-22 01:30:01'),
(447,'admin_root','ADMIN_LOGIN','session','2026-12-22 13:05:15'),
(448,'admin_root','LOGOUT','session','2026-12-22 13:05:15'),
(449,'admin_root','ADMIN_LOGIN','session','2026-12-22 13:08:07'),
(450,'admin_root','LMS_CREATE_years','78cde65f-35a7-474d-8068-5e3c4ac036f2','2026-12-22 13:08:07'),
(451,'admin_root','LMS_CREATE_semesters','2dbc0bf8-9f35-4492-9f14-31d0076162a1','2026-12-22 13:08:08'),
(452,'admin_root','LMS_CREATE_subjects','e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9','2026-12-22 13:08:08'),
(453,'admin_root','LMS_CREATE_classes','SG8d9d0b6a76f1','2026-12-22 13:08:08'),
(454,'admin_root','LMS_STUDENT_CREATED','SGA8D9D0B6A76F1','2026-12-22 13:08:08'),
(455,'admin_root','LMS_CREATE_enrolments','3df5774d-bf50-4e3d-b0b2-85919aebcc5f','2026-12-22 13:08:08'),
(456,'admin_root','LMS_STUDENT_CREATED','SGB8D9D0B6A76F1','2026-12-22 13:08:08'),
(457,'admin_root','LMS_CREATE_enrolments','f0eae695-78f0-4a9e-a85f-ecf85426ae02','2026-12-22 13:08:08'),
(458,'admin_root','ACCOUNT_CREATED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:08:08'),
(459,'admin_root','ACCOUNT_CREATED','sign_board_8d9d0b6a76f1','2026-12-22 13:08:08'),
(460,'admin_root','ACCOUNT_CREATED','sign_student_8d9d0b6a76f1','2026-12-22 13:08:09'),
(461,'admin_root','LMS_CREATE_teacher-assignments','032652bb-caa6-4637-b8ae-daa646c2ddad','2026-12-22 13:08:09'),
(462,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:09:00'),
(463,'sign_teacher_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:09:00'),
(464,'admin_root','ADMIN_TOTP_ISSUED','sign_board_8d9d0b6a76f1','2026-12-22 13:09:00'),
(465,'sign_board_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:09:01'),
(466,'admin_root','ADMIN_TOTP_ISSUED','sign_student_8d9d0b6a76f1','2026-12-22 13:09:01'),
(467,'sign_student_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:09:01'),
(468,'sign_teacher_8d9d0b6a76f1','LMS_CREATE_grade-sheets','23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:09:01'),
(469,'sign_teacher_8d9d0b6a76f1','LMS_CREATE_grades','eb21256a-5a8e-416f-a197-6e60da2a8887','2026-12-22 13:09:01'),
(470,'sign_teacher_8d9d0b6a76f1','LMS_CREATE_grades','03e8dead-3e2e-42cd-af8b-8710527a7ffa','2026-12-22 13:09:01'),
(471,'sign_teacher_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:09:02'),
(472,'sign_teacher_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:09:02'),
(473,'sign_teacher_8d9d0b6a76f1','LMS_UPDATE_grades','eb21256a-5a8e-416f-a197-6e60da2a8887','2026-12-22 13:09:02'),
(474,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:09:02'),
(475,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:10:00'),
(476,'sign_teacher_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:10:00'),
(477,'sign_teacher_8d9d0b6a76f1','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:10:00'),
(478,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:10:01'),
(479,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:11:00'),
(480,'sign_teacher_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:11:00'),
(481,'sign_teacher_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:11:00'),
(482,'sign_teacher_8d9d0b6a76f1','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:11:00'),
(483,'sign_teacher_8d9d0b6a76f1','LMS_UPDATE_grade-sheets','23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:11:01'),
(484,'sign_teacher_8d9d0b6a76f1','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:11:01'),
(485,'sign_teacher_8d9d0b6a76f1','LMS_CREATE_appeals','23de1318-23b2-49c7-8a28-84f1f0a462f6','2026-12-22 13:11:01'),
(486,'admin_root','ADMIN_TOTP_ISSUED','sign_board_8d9d0b6a76f1','2026-12-22 13:11:01'),
(487,'sign_board_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','APPEAL_APPROVE:23de1318-23b2-49c7-8a28-84f1f0a462f6','2026-12-22 13:11:01'),
(488,'sign_board_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:11:02'),
(489,'sign_board_8d9d0b6a76f1','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:11:02'),
(490,'sign_board_8d9d0b6a76f1','LMS_UPDATE_appeals','23de1318-23b2-49c7-8a28-84f1f0a462f6','2026-12-22 13:11:02'),
(491,'sign_board_8d9d0b6a76f1','DIGITAL_SIGNATURE_CREATED','APPEAL_APPROVE:23de1318-23b2-49c7-8a28-84f1f0a462f6','2026-12-22 13:11:02'),
(492,'sign_teacher_8d9d0b6a76f1','LMS_UPDATE_grades','eb21256a-5a8e-416f-a197-6e60da2a8887','2026-12-22 13:11:02'),
(493,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:11:02'),
(494,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:12:00'),
(495,'sign_teacher_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:12:00'),
(496,'sign_teacher_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:12:01'),
(497,'sign_teacher_8d9d0b6a76f1','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:12:01'),
(498,'sign_teacher_8d9d0b6a76f1','LMS_UPDATE_grade-sheets','23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:12:01'),
(499,'sign_teacher_8d9d0b6a76f1','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:23faf39b-9e40-43bf-b1ee-b25e25897802','2026-12-22 13:12:01'),
(500,'sign_board_8d9d0b6a76f1','LMS_CREATE_timetable','49d57a90-df5f-45e1-850c-aa5d5754a15f','2026-12-22 13:12:01'),
(501,'admin_root','ADMIN_TOTP_ISSUED','sign_board_8d9d0b6a76f1','2026-12-22 13:12:01'),
(502,'sign_board_8d9d0b6a76f1','SIGNATURE_CHALLENGE_CREATED','TIMETABLE_APPROVE:49d57a90-df5f-45e1-850c-aa5d5754a15f','2026-12-22 13:12:01'),
(503,'sign_board_8d9d0b6a76f1','USER_LOGIN','session','2026-12-22 13:12:02'),
(504,'sign_board_8d9d0b6a76f1','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:12:02'),
(505,'sign_board_8d9d0b6a76f1','LMS_UPDATE_timetable','49d57a90-df5f-45e1-850c-aa5d5754a15f','2026-12-22 13:12:02'),
(506,'sign_board_8d9d0b6a76f1','DIGITAL_SIGNATURE_CREATED','TIMETABLE_APPROVE:49d57a90-df5f-45e1-850c-aa5d5754a15f','2026-12-22 13:12:02'),
(507,'sign_teacher_8d9d0b6a76f1','LOGOUT','session','2026-12-22 13:12:02'),
(508,'sign_board_8d9d0b6a76f1','LOGOUT','session','2026-12-22 13:12:02'),
(509,'sign_student_8d9d0b6a76f1','LOGOUT','session','2026-12-22 13:12:02'),
(510,'admin_root','LOGOUT','session','2026-12-22 13:12:02'),
(511,'admin_root','ADMIN_LOGIN','session','2026-12-22 13:28:49'),
(512,'admin_root','LMS_CREATE_years','54934d1b-501c-42bc-89a1-5c290648a2dc','2026-12-22 13:28:49'),
(513,'admin_root','LMS_CREATE_semesters','a97ae90a-490f-4797-84ec-863288503a35','2026-12-22 13:28:49'),
(514,'admin_root','LMS_CREATE_subjects','2df999a0-34c7-4d9c-b2e7-7e946ebb1e51','2026-12-22 13:28:49'),
(515,'admin_root','LMS_CREATE_classes','SGe0cb2d8f1853','2026-12-22 13:28:49'),
(516,'admin_root','LMS_STUDENT_CREATED','SGAE0CB2D8F1853','2026-12-22 13:28:49'),
(517,'admin_root','LMS_CREATE_enrolments','a296e46d-9d04-4743-a6f6-23274f672585','2026-12-22 13:28:49'),
(518,'admin_root','LMS_STUDENT_CREATED','SGBE0CB2D8F1853','2026-12-22 13:28:49'),
(519,'admin_root','LMS_CREATE_enrolments','3925d7f3-4959-4729-8b6e-70d9885c397a','2026-12-22 13:28:49'),
(520,'admin_root','ACCOUNT_CREATED','sign_teacher_e0cb2d8f1853','2026-12-22 13:28:49'),
(521,'admin_root','ACCOUNT_CREATED','sign_board_e0cb2d8f1853','2026-12-22 13:28:50'),
(522,'admin_root','ACCOUNT_CREATED','sign_student_e0cb2d8f1853','2026-12-22 13:28:50'),
(523,'admin_root','LMS_CREATE_teacher-assignments','e3004198-8633-4878-b681-937149cbb3bc','2026-12-22 13:28:50'),
(524,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:29:00'),
(525,'sign_teacher_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:29:00'),
(526,'admin_root','ADMIN_TOTP_ISSUED','sign_board_e0cb2d8f1853','2026-12-22 13:29:00'),
(527,'sign_board_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:29:01'),
(528,'admin_root','ADMIN_TOTP_ISSUED','sign_student_e0cb2d8f1853','2026-12-22 13:29:01'),
(529,'sign_student_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:29:01'),
(530,'sign_teacher_e0cb2d8f1853','LMS_CREATE_grade-sheets','54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:29:01'),
(531,'sign_teacher_e0cb2d8f1853','LMS_CREATE_grades','8ee7b365-1e95-410a-b9ef-ada50cab76f5','2026-12-22 13:29:01'),
(532,'sign_teacher_e0cb2d8f1853','LMS_CREATE_grades','601490df-c775-421b-a6a1-011407be8010','2026-12-22 13:29:01'),
(533,'sign_teacher_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:29:01'),
(534,'sign_teacher_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:29:01'),
(535,'sign_teacher_e0cb2d8f1853','LMS_UPDATE_grades','8ee7b365-1e95-410a-b9ef-ada50cab76f5','2026-12-22 13:29:01'),
(536,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:29:02'),
(537,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:30:00'),
(538,'sign_teacher_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:30:00'),
(539,'sign_teacher_e0cb2d8f1853','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:30:00'),
(540,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:30:00'),
(541,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:31:00'),
(542,'sign_teacher_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:31:00'),
(543,'sign_teacher_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:31:00'),
(544,'sign_teacher_e0cb2d8f1853','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:31:00'),
(545,'sign_teacher_e0cb2d8f1853','LMS_UPDATE_grade-sheets','54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:31:00'),
(546,'sign_teacher_e0cb2d8f1853','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:31:00'),
(547,'sign_teacher_e0cb2d8f1853','LMS_CREATE_appeals','6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','2026-12-22 13:31:01'),
(548,'admin_root','ADMIN_TOTP_ISSUED','sign_board_e0cb2d8f1853','2026-12-22 13:31:01'),
(549,'sign_board_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','APPEAL_APPROVE:6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','2026-12-22 13:31:01'),
(550,'sign_board_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:31:01'),
(551,'sign_board_e0cb2d8f1853','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:31:01'),
(552,'sign_board_e0cb2d8f1853','LMS_UPDATE_appeals','6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','2026-12-22 13:31:02'),
(553,'sign_board_e0cb2d8f1853','DIGITAL_SIGNATURE_CREATED','APPEAL_APPROVE:6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','2026-12-22 13:31:02'),
(554,'sign_teacher_e0cb2d8f1853','LMS_UPDATE_grades','8ee7b365-1e95-410a-b9ef-ada50cab76f5','2026-12-22 13:31:02'),
(555,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:31:02'),
(556,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_e0cb2d8f1853','2026-12-22 13:32:00'),
(557,'sign_teacher_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:32:00'),
(558,'sign_teacher_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:32:00'),
(559,'sign_teacher_e0cb2d8f1853','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:32:00'),
(560,'sign_teacher_e0cb2d8f1853','LMS_UPDATE_grade-sheets','54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:32:00'),
(561,'sign_teacher_e0cb2d8f1853','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:54692305-c868-45a5-b134-c072e1057325','2026-12-22 13:32:00'),
(562,'sign_board_e0cb2d8f1853','LMS_CREATE_timetable','f50e5124-33df-45da-88e4-ffb3bc67d3b2','2026-12-22 13:32:01'),
(563,'admin_root','ADMIN_TOTP_ISSUED','sign_board_e0cb2d8f1853','2026-12-22 13:32:01'),
(564,'sign_board_e0cb2d8f1853','SIGNATURE_CHALLENGE_CREATED','TIMETABLE_APPROVE:f50e5124-33df-45da-88e4-ffb3bc67d3b2','2026-12-22 13:32:01'),
(565,'sign_board_e0cb2d8f1853','USER_LOGIN','session','2026-12-22 13:32:01'),
(566,'sign_board_e0cb2d8f1853','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:32:01'),
(567,'sign_board_e0cb2d8f1853','LMS_UPDATE_timetable','f50e5124-33df-45da-88e4-ffb3bc67d3b2','2026-12-22 13:32:01'),
(568,'sign_board_e0cb2d8f1853','DIGITAL_SIGNATURE_CREATED','TIMETABLE_APPROVE:f50e5124-33df-45da-88e4-ffb3bc67d3b2','2026-12-22 13:32:01'),
(569,'sign_teacher_e0cb2d8f1853','LOGOUT','session','2026-12-22 13:32:01'),
(570,'sign_board_e0cb2d8f1853','LOGOUT','session','2026-12-22 13:32:01'),
(571,'sign_student_e0cb2d8f1853','LOGOUT','session','2026-12-22 13:32:01'),
(572,'admin_root','LOGOUT','session','2026-12-22 13:32:02'),
(573,'admin_root','ADMIN_LOGIN','session','2026-12-22 13:34:34'),
(574,'admin_root','LMS_CREATE_years','3ff57f66-4900-46ca-917b-3831b56fe743','2026-12-22 13:34:34'),
(575,'admin_root','LMS_CREATE_semesters','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','2026-12-22 13:34:35'),
(576,'admin_root','LMS_CREATE_subjects','0cb0a543-187a-4c19-971a-9faddfff7e20','2026-12-22 13:34:35'),
(577,'admin_root','LMS_CREATE_classes','SG4755fd0c142b','2026-12-22 13:34:35'),
(578,'admin_root','LMS_STUDENT_CREATED','SGA4755FD0C142B','2026-12-22 13:34:35'),
(579,'admin_root','LMS_CREATE_enrolments','a44b2e67-9877-40b9-9794-bfc65e0b3415','2026-12-22 13:34:35'),
(580,'admin_root','LMS_STUDENT_CREATED','SGB4755FD0C142B','2026-12-22 13:34:35'),
(581,'admin_root','LMS_CREATE_enrolments','32cf15ad-5f6e-46a4-86dd-5af52004438f','2026-12-22 13:34:35'),
(582,'admin_root','ACCOUNT_CREATED','sign_teacher_4755fd0c142b','2026-12-22 13:34:35'),
(583,'admin_root','ACCOUNT_CREATED','sign_board_4755fd0c142b','2026-12-22 13:34:35'),
(584,'admin_root','ACCOUNT_CREATED','sign_student_4755fd0c142b','2026-12-22 13:34:36'),
(585,'admin_root','LMS_CREATE_teacher-assignments','0227082d-37f6-485f-8128-8396713a31ae','2026-12-22 13:34:36'),
(586,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:35:00'),
(587,'sign_teacher_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:35:00'),
(588,'admin_root','ADMIN_TOTP_ISSUED','sign_board_4755fd0c142b','2026-12-22 13:35:00'),
(589,'sign_board_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:35:00'),
(590,'admin_root','ADMIN_TOTP_ISSUED','sign_student_4755fd0c142b','2026-12-22 13:35:01'),
(591,'sign_student_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:35:01'),
(592,'sign_teacher_4755fd0c142b','LMS_CREATE_grade-sheets','143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:35:01'),
(593,'sign_teacher_4755fd0c142b','LMS_CREATE_grades','4df6e05d-4bdc-410b-b0ae-5269cf275fa8','2026-12-22 13:35:01'),
(594,'sign_teacher_4755fd0c142b','LMS_CREATE_grades','b0faaa14-6431-4910-b9e5-6f72bd8fbb09','2026-12-22 13:35:01'),
(595,'sign_teacher_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:35:01'),
(596,'sign_teacher_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:35:01'),
(597,'sign_teacher_4755fd0c142b','LMS_UPDATE_grades','4df6e05d-4bdc-410b-b0ae-5269cf275fa8','2026-12-22 13:35:01'),
(598,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:35:01'),
(599,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:36:00'),
(600,'sign_teacher_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:36:00'),
(601,'sign_teacher_4755fd0c142b','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:36:00'),
(602,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:36:00'),
(603,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:37:00'),
(604,'sign_teacher_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:37:00'),
(605,'sign_teacher_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:37:00'),
(606,'sign_teacher_4755fd0c142b','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:37:00'),
(607,'sign_teacher_4755fd0c142b','LMS_UPDATE_grade-sheets','143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:37:00'),
(608,'sign_teacher_4755fd0c142b','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:37:00'),
(609,'sign_teacher_4755fd0c142b','LMS_CREATE_appeals','30f76b49-add3-4c40-b863-981ed6114e05','2026-12-22 13:37:01'),
(610,'admin_root','ADMIN_TOTP_ISSUED','sign_board_4755fd0c142b','2026-12-22 13:37:01'),
(611,'sign_board_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','APPEAL_APPROVE:30f76b49-add3-4c40-b863-981ed6114e05','2026-12-22 13:37:01'),
(612,'sign_board_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:37:01'),
(613,'sign_board_4755fd0c142b','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:37:01'),
(614,'sign_board_4755fd0c142b','LMS_UPDATE_appeals','30f76b49-add3-4c40-b863-981ed6114e05','2026-12-22 13:37:01'),
(615,'sign_board_4755fd0c142b','DIGITAL_SIGNATURE_CREATED','APPEAL_APPROVE:30f76b49-add3-4c40-b863-981ed6114e05','2026-12-22 13:37:01'),
(616,'sign_teacher_4755fd0c142b','LMS_UPDATE_grades','4df6e05d-4bdc-410b-b0ae-5269cf275fa8','2026-12-22 13:37:01'),
(617,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:37:02'),
(618,'admin_root','ADMIN_TOTP_ISSUED','sign_teacher_4755fd0c142b','2026-12-22 13:38:00'),
(619,'sign_teacher_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:38:00'),
(620,'sign_teacher_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:38:00'),
(621,'sign_teacher_4755fd0c142b','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:38:00'),
(622,'sign_teacher_4755fd0c142b','LMS_UPDATE_grade-sheets','143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:38:00'),
(623,'sign_teacher_4755fd0c142b','DIGITAL_SIGNATURE_CREATED','GRADE_SHEET_LOCK:143b076b-696f-4b8d-9a8d-f3ee439012b1','2026-12-22 13:38:00'),
(624,'sign_board_4755fd0c142b','LMS_CREATE_timetable','6843a8cf-f0ed-4dfe-aa7c-73364dfea267','2026-12-22 13:38:01'),
(625,'admin_root','ADMIN_TOTP_ISSUED','sign_board_4755fd0c142b','2026-12-22 13:38:01'),
(626,'sign_board_4755fd0c142b','SIGNATURE_CHALLENGE_CREATED','TIMETABLE_APPROVE:6843a8cf-f0ed-4dfe-aa7c-73364dfea267','2026-12-22 13:38:01'),
(627,'sign_board_4755fd0c142b','USER_LOGIN','session','2026-12-22 13:38:01'),
(628,'sign_board_4755fd0c142b','SIGNING_REAUTHENTICATED','local-certificate','2026-12-22 13:38:01'),
(629,'sign_board_4755fd0c142b','LMS_UPDATE_timetable','6843a8cf-f0ed-4dfe-aa7c-73364dfea267','2026-12-22 13:38:01'),
(630,'sign_board_4755fd0c142b','DIGITAL_SIGNATURE_CREATED','TIMETABLE_APPROVE:6843a8cf-f0ed-4dfe-aa7c-73364dfea267','2026-12-22 13:38:01'),
(631,'sign_student_4755fd0c142b','AI_CHAT_REQUEST','qwen3','2026-12-22 13:38:01'),
(632,'sign_student_4755fd0c142b','AI_CHAT_COMPLETE','qwen3','2026-12-22 13:38:08'),
(633,'sign_teacher_4755fd0c142b','LOGOUT','session','2026-12-22 13:38:08'),
(634,'sign_board_4755fd0c142b','LOGOUT','session','2026-12-22 13:38:08'),
(635,'sign_student_4755fd0c142b','LOGOUT','session','2026-12-22 13:38:08'),
(636,'admin_root','LOGOUT','session','2026-12-22 13:38:08'),
(637,'admin_root','ADMIN_LOGIN','session','2026-12-22 13:47:14'),
(638,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_board_4755fd0c142b','2026-12-22 13:47:14'),
(639,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_board_8d9d0b6a76f1','2026-12-22 13:47:14'),
(640,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_board_e0cb2d8f1853','2026-12-22 13:47:14'),
(641,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_student_4755fd0c142b','2026-12-22 13:47:14'),
(642,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_student_8d9d0b6a76f1','2026-12-22 13:47:14'),
(643,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_student_e0cb2d8f1853','2026-12-22 13:47:14'),
(644,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_teacher_4755fd0c142b','2026-12-22 13:47:14'),
(645,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_teacher_8d9d0b6a76f1','2026-12-22 13:47:14'),
(646,'admin_root','ACCOUNT_ACCESS_UPDATED','sign_teacher_e0cb2d8f1853','2026-12-22 13:47:14'),
(647,'admin_root','LOGOUT','session','2026-12-22 13:47:15'),
(648,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:17:37'),
(649,'admin_root','LMS_CREATE_years','3e16cc97-c5c6-48e6-9c2c-7305cf928616','2026-12-22 14:17:37'),
(650,'admin_root','LMS_CREATE_classes','NATIVE_DEVICE_1797949055948','2026-12-22 14:17:37'),
(651,'admin_root','ACCOUNT_CREATED','native_device_1797949055948','2026-12-22 14:17:37'),
(652,'native_device_1797949055948','LOGIN_FAILED','session','2026-12-22 14:17:37'),
(653,'admin_root','ADMIN_TOTP_ISSUED','native_device_1797949055948','2026-12-22 14:17:37'),
(654,'native_device_1797949055948','LOGIN_FAILED','session','2026-12-22 14:18:02'),
(655,'admin_root','ADMIN_TOTP_ISSUED','native_device_1797949055948','2026-12-22 14:18:02'),
(656,'native_device_1797949055948','USER_LOGIN','session','2026-12-22 14:18:02'),
(657,'admin_root','LOGOUT','session','2026-12-22 14:18:02'),
(658,'native_device_1797949055948','LOGOUT','session','2026-12-22 14:18:02'),
(659,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:18:02'),
(660,'admin_root','LOGOUT','session','2026-12-22 14:18:03'),
(661,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:24:28'),
(662,'admin_root','ACCOUNT_ACCESS_UPDATED','native_device_1797949055948','2026-12-22 14:24:28'),
(663,'admin_root','LOGOUT','session','2026-12-22 14:24:28'),
(664,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:30:55'),
(665,'admin_root','LMS_CREATE_years','7c72389d-3459-48dc-8707-a1621a6e484d','2026-12-22 14:30:55'),
(666,'admin_root','LMS_CREATE_classes','NATIVE_DEVICE_1797949854670','2026-12-22 14:30:55'),
(667,'admin_root','ACCOUNT_CREATED','native_device_1797949854670','2026-12-22 14:30:56'),
(668,'admin_root','LMS_CREATE_semesters','46e01b44-93ed-4911-bf37-4a4dcee936d6','2026-12-22 14:30:56'),
(669,'admin_root','LMS_CREATE_subjects','cfdcde69-bec1-4a2e-b580-57f13d761723','2026-12-22 14:30:56'),
(670,'admin_root','LMS_CREATE_teacher-assignments','27827fb8-a014-4db8-86f4-87e532521ea9','2026-12-22 14:30:56'),
(671,'native_device_1797949854670','LOGIN_FAILED','session','2026-12-22 14:30:56'),
(672,'admin_root','ADMIN_TOTP_ISSUED','native_device_1797949854670','2026-12-22 14:30:56'),
(673,'native_device_1797949854670','LOGIN_FAILED','session','2026-12-22 14:31:02'),
(674,'admin_root','ADMIN_TOTP_ISSUED','native_device_1797949854670','2026-12-22 14:31:02'),
(675,'native_device_1797949854670','USER_LOGIN','session','2026-12-22 14:31:02'),
(676,'admin_root','LOGOUT','session','2026-12-22 14:31:02'),
(677,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:31:02'),
(678,'native_device_1797949854670','LOGOUT','session','2026-12-22 14:31:02'),
(679,'native_device_1797949854670','LOGIN_FAILED','session','2026-12-22 14:31:03'),
(680,'admin_root','ADMIN_TOTP_ISSUED','native_device_1797949854670','2026-12-22 14:32:01'),
(681,'native_device_1797949854670','USER_LOGIN','session','2026-12-22 14:32:03'),
(682,'native_device_1797949854670','LOGOUT','session','2026-12-22 14:32:03'),
(683,'admin_root','ACCOUNT_ACCESS_UPDATED','native_device_1797949854670','2026-12-22 14:32:04'),
(684,'admin_root','LOGOUT','session','2026-12-22 14:32:04'),
(685,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:46:57'),
(686,'admin_root','LMS_CREATE_years','ce0fbedd-3b53-4e56-804f-06b01c8e48ee','2026-12-22 14:46:57'),
(687,'admin_root','LMS_CREATE_semesters','a552800e-f1d9-48ab-8907-acff4181ae41','2026-12-22 14:46:57'),
(688,'admin_root','LMS_CREATE_subjects','ef992cb6-a676-461a-8a8b-03cd2382253c','2026-12-22 14:46:57'),
(689,'admin_root','LMS_CREATE_classes','FDb0fbb250d203','2026-12-22 14:46:57'),
(690,'admin_root','LMS_CREATE_classes','FOb0fbb250d203','2026-12-22 14:46:57'),
(691,'admin_root','LMS_STUDENT_CREATED','FDAB0FBB250D203','2026-12-22 14:46:57'),
(692,'admin_root','LMS_CREATE_enrolments','dc3ba4e9-7f0e-41da-96db-3cb3f579e7a3','2026-12-22 14:46:57'),
(693,'admin_root','LMS_STUDENT_CREATED','FDBB0FBB250D203','2026-12-22 14:46:57'),
(694,'admin_root','LMS_CREATE_enrolments','d27b9538-6b63-495b-a236-5520dba6addc','2026-12-22 14:46:57'),
(695,'admin_root','ACCOUNT_CREATED','fd_b0fbb250d203_teacher','2026-12-22 14:46:58'),
(696,'admin_root','ACCOUNT_CREATED','fd_b0fbb250d203_student','2026-12-22 14:46:58'),
(697,'admin_root','ACCOUNT_CREATED','fd_b0fbb250d203_parent','2026-12-22 14:46:58'),
(698,'admin_root','LMS_CREATE_teacher-assignments','10bc1266-773e-491b-bf91-4e6650bc001d','2026-12-22 14:46:58'),
(699,'admin_root','ADMIN_TOTP_ISSUED','fd_b0fbb250d203_teacher','2026-12-22 14:46:58'),
(700,'admin_root','ADMIN_TOTP_ISSUED','fd_b0fbb250d203_teacher','2026-12-22 14:47:00'),
(701,'fd_b0fbb250d203_teacher','USER_LOGIN','session','2026-12-22 14:47:01'),
(702,'fd_b0fbb250d203_teacher','LMS_CREATE_attendance','ca75a0d5-0190-4891-a4a2-2aa0eceaa530','2026-12-22 14:47:01'),
(703,'fd_b0fbb250d203_teacher','LMS_CREATE_attendance','3a79a3b0-30a7-4cc8-a552-d7119a27bad2','2026-12-22 14:47:01'),
(704,'fd_b0fbb250d203_student','LOGIN_FAILED','session','2026-12-22 14:47:01'),
(705,'admin_root','ADMIN_TOTP_ISSUED','fd_b0fbb250d203_student','2026-12-22 14:47:01'),
(706,'fd_b0fbb250d203_student','USER_LOGIN','session','2026-12-22 14:47:01'),
(707,'fd_b0fbb250d203_student','LOGIN_FAILED','session','2026-12-22 14:47:02'),
(708,'admin_root','ADMIN_TOTP_ISSUED','fd_b0fbb250d203_parent','2026-12-22 14:47:02'),
(709,'fd_b0fbb250d203_parent','USER_LOGIN','session','2026-12-22 14:47:02'),
(710,'admin_root','LOGOUT','session','2026-12-22 14:47:02'),
(711,'fd_b0fbb250d203_student','LOGOUT','session','2026-12-22 14:47:02'),
(712,'fd_b0fbb250d203_teacher','LOGOUT','session','2026-12-22 14:47:02'),
(713,'fd_b0fbb250d203_parent','LOGOUT','session','2026-12-22 14:47:02'),
(714,'admin_root','ADMIN_LOGIN','session','2026-12-22 14:47:03'),
(715,'admin_root','ACCOUNT_ACCESS_UPDATED','fd_b0fbb250d203_teacher','2026-12-22 14:47:03'),
(716,'admin_root','ACCOUNT_ACCESS_UPDATED','fd_b0fbb250d203_student','2026-12-22 14:47:03'),
(717,'admin_root','ACCOUNT_ACCESS_UPDATED','fd_b0fbb250d203_parent','2026-12-22 14:47:03'),
(718,'admin_root','LOGOUT','session','2026-12-22 14:47:03'),
(719,'admin_root','ADMIN_LOGIN','session','2026-12-22 15:07:08'),
(720,'admin_root','ADMIN_LOGIN','session','2026-12-22 15:07:21'),
(721,'admin_root','LOGOUT','session','2026-12-22 15:07:26'),
(722,'admin_root','ADMIN_LOGIN','session','2026-12-22 15:07:36'),
(723,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 15:07:52'),
(724,'admin_root','LOGOUT','session','2026-12-22 15:08:02'),
(725,'admin_root','ADMIN_LOGIN','session','2026-12-22 15:08:24'),
(726,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 15:08:40'),
(727,'admin_root','LOGOUT','session','2026-12-22 15:08:49'),
(728,'admin_root','ADMIN_LOGIN','session','2026-12-22 15:44:15'),
(729,'admin_root','ADMIN_TOTP_ISSUED','hs_nguyen_an_12a1','2026-12-22 15:44:15'),
(730,'hs_nguyen_an_12a1','USER_LOGIN','session','2026-12-22 15:44:16'),
(731,'hs_nguyen_an_12a1','AI_CHAT_REQUEST','qwen3','2026-12-22 15:44:17'),
(732,'hs_nguyen_an_12a1','AI_CHAT_COMPLETE','qwen3','2026-12-22 15:44:22'),
(733,'hs_nguyen_an_12a1','LOGOUT','session','2026-12-22 15:44:22'),
(734,'admin_root','LOGOUT','session','2026-12-22 15:44:22');
/*!40000 ALTER TABLE `audit_events` ENABLE KEYS */;

--
-- Table structure for table `classes`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `classes` (
  `class_id` varchar(30) NOT NULL,
  `display_name` varchar(80) NOT NULL,
  PRIMARY KEY (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `classes`
--

/*!40000 ALTER TABLE `classes` DISABLE KEYS */;
INSERT INTO `classes` VALUES
('10A1','10A1'),
('11A2','11A2'),
('12A1','12A1'),
('FDb0fbb250d203','Lớp fixture FDb0fbb250d203'),
('FL1797900663691735','Lớp Flutter fixture'),
('FL1797902882076161','Lớp Flutter fixture'),
('FOb0fbb250d203','Lớp fixture FOb0fbb250d203'),
('NATIVE_1797900845811','Lớp kiểm thử Native'),
('NATIVE_1797902816600','Lớp kiểm thử Native'),
('NATIVE_DEVICE_1797949055948','Lớp thiết bị Native'),
('NATIVE_DEVICE_1797949854670','Lớp thiết bị Native'),
('SG4755fd0c142b','Lớp ký staging 4755fd0c142b'),
('SG8d9d0b6a76f1','Lớp ký staging 8d9d0b6a76f1'),
('SGe0cb2d8f1853','Lớp ký staging e0cb2d8f1853'),
('T1797899365','Lớp staging'),
('T1797900421','Lớp staging'),
('T1797902069','Lớp staging'),
('T1797902547','Lớp staging');
/*!40000 ALTER TABLE `classes` ENABLE KEYS */;

--
-- Table structure for table `flyway_schema_history`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `flyway_schema_history` (
  `installed_rank` int(11) NOT NULL,
  `version` varchar(50) DEFAULT NULL,
  `description` varchar(200) NOT NULL,
  `type` varchar(20) NOT NULL,
  `script` varchar(1000) NOT NULL,
  `checksum` int(11) DEFAULT NULL,
  `installed_by` varchar(100) NOT NULL,
  `installed_on` timestamp NOT NULL DEFAULT current_timestamp(),
  `execution_time` int(11) NOT NULL,
  `success` tinyint(1) NOT NULL,
  PRIMARY KEY (`installed_rank`),
  KEY `flyway_schema_history_s_idx` (`success`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `flyway_schema_history`
--

/*!40000 ALTER TABLE `flyway_schema_history` DISABLE KEYS */;
INSERT INTO `flyway_schema_history` VALUES
(1,'1','single database','SQL','V1__single_database.sql',-137073338,'authshield_migrate','2026-12-21 18:13:45',200,1),
(2,'2','lms workflows','SQL','V2__lms_workflows.sql',-858222486,'authshield_v3_migrate','2026-12-22 00:28:57',257,1),
(3,'3','signatures and account history','SQL','V3__signatures_and_account_history.sql',-1949091675,'authshield_v3_migrate','2026-12-22 00:28:57',136,1);
/*!40000 ALTER TABLE `flyway_schema_history` ENABLE KEYS */;

--
-- Table structure for table `grade_appeals`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `grade_appeals` (
  `appeal_code` varchar(50) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `maker_username` varchar(80) NOT NULL,
  `checker_username` varchar(80) DEFAULT NULL,
  `reason` varchar(2000) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'PENDING_APPROVAL',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `unlock_expires_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`appeal_code`),
  KEY `class_id` (`class_id`,`student_code`),
  KEY `maker_username` (`maker_username`),
  KEY `checker_username` (`checker_username`),
  CONSTRAINT `grade_appeals_ibfk_1` FOREIGN KEY (`class_id`, `student_code`) REFERENCES `grades` (`class_id`, `student_code`),
  CONSTRAINT `grade_appeals_ibfk_2` FOREIGN KEY (`maker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `grade_appeals_ibfk_3` FOREIGN KEY (`checker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`checker_username` is null or `checker_username` <> `maker_username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `grade_appeals`
--

/*!40000 ALTER TABLE `grade_appeals` DISABLE KEYS */;
/*!40000 ALTER TABLE `grade_appeals` ENABLE KEYS */;

--
-- Table structure for table `grades`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `grades` (
  `class_id` varchar(30) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `tx1` decimal(4,2) NOT NULL CHECK (`tx1` between 0 and 10),
  `tx2` decimal(4,2) NOT NULL CHECK (`tx2` between 0 and 10),
  `exempt_tx2` tinyint(1) NOT NULL DEFAULT 0,
  `midterm` decimal(4,2) NOT NULL CHECK (`midterm` between 0 and 10),
  `final_exam` decimal(4,2) NOT NULL CHECK (`final_exam` between 0 and 10),
  `average_score` decimal(3,1) NOT NULL CHECK (`average_score` between 0 and 10),
  `academic_rank` varchar(20) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'DRAFT' CHECK (`status` in ('DRAFT','LOCKED_S3','UNLOCKED_FOR_EDIT')),
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`class_id`,`student_code`),
  KEY `student_code` (`student_code`),
  CONSTRAINT `grades_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `grades_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`),
  CONSTRAINT `grades_ibfk_3` FOREIGN KEY (`class_id`, `student_code`) REFERENCES `students` (`class_id`, `student_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `grades`
--

/*!40000 ALTER TABLE `grades` DISABLE KEYS */;
INSERT INTO `grades` VALUES
('12A1','HS001',9.25,8.00,0,8.50,9.00,8.8,'GIOI','DRAFT',2),
('12A1','HS002',7.50,7.00,0,6.50,6.50,6.7,'KHA','LOCKED_S3',0),
('12A1','HS003',8.00,0.00,1,8.00,8.00,8.0,'GIOI','DRAFT',0),
('12A1','HS004',4.50,4.00,0,4.50,4.50,4.4,'YEU','DRAFT',0);
/*!40000 ALTER TABLE `grades` ENABLE KEYS */;

--
-- Table structure for table `lms_appeals`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_appeals` (
  `id` varchar(36) NOT NULL,
  `sheet_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `maker_username` varchar(80) NOT NULL,
  `checker_username` varchar(80) DEFAULT NULL,
  `reason` varchar(2000) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `signature_id` varchar(36) DEFAULT NULL,
  `approved_at` timestamp NULL DEFAULT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `sheet_id` (`sheet_id`),
  KEY `student_code` (`student_code`),
  KEY `maker_username` (`maker_username`),
  KEY `checker_username` (`checker_username`),
  KEY `lms_appeal_signature_fk` (`signature_id`),
  CONSTRAINT `lms_appeal_signature_fk` FOREIGN KEY (`signature_id`) REFERENCES `signature_records` (`id`),
  CONSTRAINT `lms_appeals_ibfk_1` FOREIGN KEY (`sheet_id`) REFERENCES `lms_grade_sheets` (`id`),
  CONSTRAINT `lms_appeals_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`),
  CONSTRAINT `lms_appeals_ibfk_3` FOREIGN KEY (`maker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_appeals_ibfk_4` FOREIGN KEY (`checker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`checker_username` is null or `checker_username` <> `maker_username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_appeals`
--

/*!40000 ALTER TABLE `lms_appeals` DISABLE KEYS */;
INSERT INTO `lms_appeals` VALUES
('23de1318-23b2-49c7-8a28-84f1f0a462f6','23faf39b-9e40-43bf-b1ee-b25e25897802','SGA8D9D0B6A76F1','sign_teacher_8d9d0b6a76f1','sign_board_8d9d0b6a76f1','Phúc khảo fixture 8d9d0b6a76f1','APPROVED','da31cfd2-5445-4466-85fa-a38afcbf34ad','2026-12-22 13:11:02',1),
('30f76b49-add3-4c40-b863-981ed6114e05','143b076b-696f-4b8d-9a8d-f3ee439012b1','SGA4755FD0C142B','sign_teacher_4755fd0c142b','sign_board_4755fd0c142b','Phúc khảo fixture 4755fd0c142b','APPROVED','0d015097-a561-4193-a766-c5cebf5ed8a3','2026-12-22 13:37:01',1),
('6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','54692305-c868-45a5-b134-c072e1057325','SGAE0CB2D8F1853','sign_teacher_e0cb2d8f1853','sign_board_e0cb2d8f1853','Phúc khảo fixture e0cb2d8f1853','APPROVED','5df7e29f-0d43-4ba4-a2bb-5b86bc6d761e','2026-12-22 13:31:02',1);
/*!40000 ALTER TABLE `lms_appeals` ENABLE KEYS */;

--
-- Table structure for table `lms_assignments`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_assignments` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `due_at` timestamp NOT NULL,
  `max_attempts` int(11) NOT NULL,
  `late_penalty_percent` int(11) NOT NULL DEFAULT 10,
  `created_by` varchar(80) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `semester_id` (`semester_id`),
  KEY `subject_id` (`subject_id`),
  KEY `created_by` (`created_by`),
  KEY `lms_assignment_scope` (`class_id`,`semester_id`,`subject_id`),
  CONSTRAINT `lms_assignments_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_assignments_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_assignments_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `lms_subjects` (`id`),
  CONSTRAINT `lms_assignments_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`max_attempts` between 1 and 10),
  CONSTRAINT `CONSTRAINT_2` CHECK (`late_penalty_percent` between 0 and 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_assignments`
--

/*!40000 ALTER TABLE `lms_assignments` DISABLE KEYS */;
INSERT INTO `lms_assignments` VALUES
('0249e757-e03f-47c3-847a-b96269aacd18','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','b1797774-6f21-4918-8bf5-aa32c181194e','Bài tập fixture','Nộp nội dung','2026-12-23 01:28:02',2,10,'fl_1797902882076161_t',0),
('4cc67de9-dfae-4b79-a80c-ae167b43f75e','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','79af579a-c9c8-4028-97a9-89fb29c5ce5e','Bài tập fixture','Nộp nội dung','2026-12-23 00:51:03',2,10,'fl_1797900663691735_t',0),
('69f57e45-7568-478d-a81b-2806424551f9','12A1','TERM-2026-HK1','SUB-MATH','Bài tập acceptance 1797899365','Bài kiểm thử nộp muộn','2026-12-01 00:00:00',1,10,'gv_kiem_pho_ht_01',0),
('9cf5728a-37a9-4fee-9d53-32064e94e56c','12A1','TERM-2026-HK1','SUB-MATH','Bài tập acceptance 1797902547','Bài kiểm thử nộp muộn','2026-12-01 00:00:00',1,10,'gv_kiem_pho_ht_01',0),
('aa43ac1f-885a-4668-a841-3bc0de34e513','12A1','TERM-2026-HK1','SUB-MATH','Bài tập acceptance 1797900421','Bài kiểm thử nộp muộn','2026-12-01 00:00:00',1,10,'gv_kiem_pho_ht_01',0),
('ASSIGN-12A1-01','12A1','TERM-2026-HK1','SUB-MATH','Bài tập ôn tập 01','Trình bày lời giải bài tập đã học.','2026-12-29 00:29:11',2,10,'gv_kiem_pho_ht_01',0),
('ba9b868a-ff7d-491a-9059-81fec02d478a','12A1','TERM-2026-HK1','SUB-MATH','Bài tập acceptance 1797902069','Bài kiểm thử nộp muộn','2026-12-01 00:00:00',1,10,'gv_kiem_pho_ht_01',0);
/*!40000 ALTER TABLE `lms_assignments` ENABLE KEYS */;

--
-- Table structure for table `lms_attendance`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_attendance` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `attendance_date` date NOT NULL,
  `period` int(11) NOT NULL,
  `status` varchar(20) NOT NULL,
  `recorded_by` varchar(80) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `class_id` (`class_id`,`semester_id`,`student_code`,`attendance_date`,`period`),
  KEY `recorded_by` (`recorded_by`),
  KEY `lms_attendance_scope` (`class_id`,`semester_id`,`attendance_date`),
  CONSTRAINT `lms_attendance_ibfk_1` FOREIGN KEY (`class_id`, `semester_id`, `student_code`) REFERENCES `lms_enrolments` (`class_id`, `semester_id`, `student_code`),
  CONSTRAINT `lms_attendance_ibfk_2` FOREIGN KEY (`recorded_by`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`period` between 1 and 12),
  CONSTRAINT `CONSTRAINT_2` CHECK (`status` in ('PRESENT','ABSENT','LATE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_attendance`
--

/*!40000 ALTER TABLE `lms_attendance` DISABLE KEYS */;
INSERT INTO `lms_attendance` VALUES
('22a80bd4-768e-4f49-9d0e-47fe388d1332','12A1','TERM-2026-HK1','HS001','2026-12-22',12,'LATE','gv_kiem_pho_ht_01',0),
('3a79a3b0-30a7-4cc8-a552-d7119a27bad2','FDb0fbb250d203','a552800e-f1d9-48ab-8907-acff4181ae41','FDBB0FBB250D203','2026-12-22',1,'PRESENT','fd_b0fbb250d203_teacher',0),
('6a7f329a-8d30-4589-ab94-a461938beda4','12A1','TERM-2026-HK1','HS001','2026-12-22',2,'LATE','gv_kiem_pho_ht_01',0),
('9a0ac268-19ac-4d02-ac23-b1782ef21091','12A1','TERM-2026-HK1','HS001','2026-12-22',1,'LATE','gv_kiem_pho_ht_01',0),
('c05498c3-2dc5-4e0b-9407-5b84765e2bdf','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','FS1797900663691735','2026-12-22',1,'PRESENT','fl_1797900663691735_t',0),
('ca75a0d5-0190-4891-a4a2-2aa0eceaa530','FDb0fbb250d203','a552800e-f1d9-48ab-8907-acff4181ae41','FDAB0FBB250D203','2026-12-22',1,'PRESENT','fd_b0fbb250d203_teacher',0),
('f38e1a92-af52-4b63-ae8b-09685b6378e8','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','FS1797902882076161','2026-12-22',1,'PRESENT','fl_1797902882076161_t',0);
/*!40000 ALTER TABLE `lms_attendance` ENABLE KEYS */;

--
-- Table structure for table `lms_classes`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_classes` (
  `id` varchar(30) NOT NULL,
  `year_id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `year_id` (`year_id`),
  CONSTRAINT `lms_classes_ibfk_1` FOREIGN KEY (`id`) REFERENCES `classes` (`class_id`),
  CONSTRAINT `lms_classes_ibfk_2` FOREIGN KEY (`year_id`) REFERENCES `lms_years` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_classes`
--

/*!40000 ALTER TABLE `lms_classes` DISABLE KEYS */;
INSERT INTO `lms_classes` VALUES
('10A1','YR-2026','10A1',0),
('11A2','YR-2026','11A2',0),
('12A1','YR-2026','12A1',0),
('FDb0fbb250d203','ce0fbedd-3b53-4e56-804f-06b01c8e48ee','Lớp fixture FDb0fbb250d203',0),
('FL1797900663691735','355aa92a-99b8-4858-9bb0-7a4067d63198','Lớp Flutter fixture',0),
('FL1797902882076161','7b522715-28aa-40c9-88ac-0a535e4c3eda','Lớp Flutter fixture',0),
('FOb0fbb250d203','ce0fbedd-3b53-4e56-804f-06b01c8e48ee','Lớp fixture FOb0fbb250d203',0),
('NATIVE_1797900845811','06b08750-3184-4f48-a224-cba5d0119b1e','Lớp kiểm thử Native',0),
('NATIVE_1797902816600','e87c6143-054b-4a9c-88d1-3b55c44e4603','Lớp kiểm thử Native',0),
('NATIVE_DEVICE_1797949055948','3e16cc97-c5c6-48e6-9c2c-7305cf928616','Lớp thiết bị Native',0),
('NATIVE_DEVICE_1797949854670','7c72389d-3459-48dc-8707-a1621a6e484d','Lớp thiết bị Native',0),
('SG4755fd0c142b','3ff57f66-4900-46ca-917b-3831b56fe743','Lớp ký staging 4755fd0c142b',0),
('SG8d9d0b6a76f1','78cde65f-35a7-474d-8068-5e3c4ac036f2','Lớp ký staging 8d9d0b6a76f1',0),
('SGe0cb2d8f1853','54934d1b-501c-42bc-89a1-5c290648a2dc','Lớp ký staging e0cb2d8f1853',0),
('T1797899365','4111e0b5-77e7-406c-9604-e225f54b9c6d','Lớp staging',0),
('T1797900421','38b2b0d6-3c5e-4798-b0ba-b69175cc8e67','Lớp staging',0),
('T1797902069','71ce8588-81ba-4244-a45a-10ce1ac8a55a','Lớp staging',0),
('T1797902547','6f86f587-ff45-4307-96b3-4fff160fa092','Lớp staging',0);
/*!40000 ALTER TABLE `lms_classes` ENABLE KEYS */;

--
-- Table structure for table `lms_enrolments`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_enrolments` (
  `id` varchar(36) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `class_id` (`class_id`,`semester_id`,`student_code`),
  KEY `semester_id` (`semester_id`),
  KEY `student_code` (`student_code`),
  CONSTRAINT `lms_enrolments_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_enrolments_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_enrolments_ibfk_3` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_enrolments`
--

/*!40000 ALTER TABLE `lms_enrolments` DISABLE KEYS */;
INSERT INTO `lms_enrolments` VALUES
('11e8d0ea-71d7-47d9-9de0-1fd181c27292','ACTIVE','T1797902547','0348c45b-0ced-4a34-84aa-93b9d2bba4f5','T1797902547',0),
('25e0551d-5606-414f-b26c-739bd1085d36','ACTIVE','T1797900421','0440453d-56a6-45d1-b488-7cf4a3e6e382','T1797900421',0),
('2a4cf566-72f6-42e3-9060-9cae11c9799a','ACTIVE','12A1','TERM-2026-HK1','HS004',0),
('32cf15ad-5f6e-46a4-86dd-5af52004438f','ACTIVE','SG4755fd0c142b','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','SGB4755FD0C142B',0),
('3925d7f3-4959-4729-8b6e-70d9885c397a','ACTIVE','SGe0cb2d8f1853','a97ae90a-490f-4797-84ec-863288503a35','SGBE0CB2D8F1853',0),
('3a910c28-0d5b-46ea-afae-305db833a4db','ACTIVE','12A1','TERM-2026-HK1','HS003',0),
('3df5774d-bf50-4e3d-b0b2-85919aebcc5f','ACTIVE','SG8d9d0b6a76f1','2dbc0bf8-9f35-4492-9f14-31d0076162a1','SGA8D9D0B6A76F1',0),
('57229c78-5ec5-43af-804c-9a0137d1b4a7','ACTIVE','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','FS1797900663691735',0),
('678049e6-6339-4239-bfbb-8a4d3382d30a','ACTIVE','12A1','TERM-2026-HK1','HS001',0),
('8a2887c1-fe4d-4dea-acba-7efed6b5d755','ACTIVE','T1797899365','1bb4adc6-f881-441c-9142-9872e3c3f524','T1797899365',0),
('9040007f-1a71-46ea-a4cd-3a698a466f90','ACTIVE','12A1','TERM-2026-HK1','HS002',0),
('a245ba1e-3c43-48bc-ac41-b8a544095a22','ACTIVE','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','FS1797902882076161',0),
('a296e46d-9d04-4743-a6f6-23274f672585','ACTIVE','SGe0cb2d8f1853','a97ae90a-490f-4797-84ec-863288503a35','SGAE0CB2D8F1853',0),
('a44b2e67-9877-40b9-9794-bfc65e0b3415','ACTIVE','SG4755fd0c142b','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','SGA4755FD0C142B',0),
('cfd2390a-bbcc-4e3c-8f36-2123e780ddc3','ACTIVE','T1797902069','02b30801-0da8-4b23-ba97-8f3cd3b61ac2','T1797902069',0),
('d27b9538-6b63-495b-a236-5520dba6addc','ACTIVE','FDb0fbb250d203','a552800e-f1d9-48ab-8907-acff4181ae41','FDBB0FBB250D203',0),
('dc3ba4e9-7f0e-41da-96db-3cb3f579e7a3','ACTIVE','FDb0fbb250d203','a552800e-f1d9-48ab-8907-acff4181ae41','FDAB0FBB250D203',0),
('f0eae695-78f0-4a9e-a85f-ecf85426ae02','ACTIVE','SG8d9d0b6a76f1','2dbc0bf8-9f35-4492-9f14-31d0076162a1','SGB8D9D0B6A76F1',0);
/*!40000 ALTER TABLE `lms_enrolments` ENABLE KEYS */;

--
-- Table structure for table `lms_exemptions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_exemptions` (
  `id` varchar(36) NOT NULL,
  `sheet_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `maker_username` varchar(80) NOT NULL,
  `checker_username` varchar(80) DEFAULT NULL,
  `reason` varchar(2000) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `sheet_id` (`sheet_id`),
  KEY `student_code` (`student_code`),
  KEY `maker_username` (`maker_username`),
  KEY `checker_username` (`checker_username`),
  CONSTRAINT `lms_exemptions_ibfk_1` FOREIGN KEY (`sheet_id`) REFERENCES `lms_grade_sheets` (`id`),
  CONSTRAINT `lms_exemptions_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`),
  CONSTRAINT `lms_exemptions_ibfk_3` FOREIGN KEY (`maker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_exemptions_ibfk_4` FOREIGN KEY (`checker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`checker_username` is null or `checker_username` <> `maker_username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_exemptions`
--

/*!40000 ALTER TABLE `lms_exemptions` DISABLE KEYS */;
INSERT INTO `lms_exemptions` VALUES
('3f19dfbe-3674-45fb-b284-76cccae36fc3','2ede1937-1cfb-4e04-a485-987fff22452c','HS001','case_test_1797902542',NULL,'Kiểm thử cùng tài khoản qua tên khác cách viết','PENDING',0),
('636d9525-86ee-458a-bb83-e49c79a3371e','b58ed637-f761-4d0f-8f41-9e339dcdbd46','FS1797902882076161','fl_1797902882076161_t','fl_1797902882076161_b','Miễn trừ fixture','APPROVED',1),
('690e92ca-e3cc-4a60-9daf-1b4712027f4d','ccb126e0-859c-4409-94fc-020ff97ca205','FS1797900663691735','fl_1797900663691735_t','fl_1797900663691735_b','Miễn trừ fixture','APPROVED',1),
('74ee00b3-9c86-45e5-b691-d897cac1ceee','4ff672ae-0bf1-44a0-88d3-a5d041facd2a','HS001','case_test_1797902064',NULL,'Kiểm thử cùng tài khoản qua tên khác cách viết','PENDING',0),
('bbe6a590-36d1-4c7d-8b5c-0a5ded97daa9','SHEET-12A1-MATH','HS003','gv_kiem_pho_ht_01','hieu_truong_01','Bảo tồn miễn trừ đã có trong dữ liệu demo cũ.','APPROVED',0),
('c08b59b6-0a06-44c0-bd53-0c5fac1a10fd','SHEET-12A1-MATH','HS001','gv_kiem_pho_ht_01','hieu_truong_01','Kiểm thử duyệt miễn điểm','APPROVED',1),
('e9906bf3-0e69-4161-8baf-80c33cf752db','SHEET-12A1-MATH','HS001','gv_kiem_pho_ht_01','hieu_truong_01','Kiểm thử duyệt miễn điểm','APPROVED',1),
('fd69ef3e-52b6-42e9-8469-6467aa02c3d7','SHEET-12A1-MATH','HS001','gv_kiem_pho_ht_01','hieu_truong_01','Kiểm thử duyệt miễn điểm','APPROVED',1);
/*!40000 ALTER TABLE `lms_exemptions` ENABLE KEYS */;

--
-- Table structure for table `lms_grade_sheets`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_grade_sheets` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL,
  `status` varchar(24) NOT NULL DEFAULT 'DRAFT',
  `version` bigint(20) NOT NULL DEFAULT 0,
  `signature_id` varchar(36) DEFAULT NULL,
  `unlock_until` timestamp NULL DEFAULT NULL,
  `unlocked_student_code` varchar(30) DEFAULT NULL,
  `unlock_maker_username` varchar(80) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `class_id` (`class_id`,`semester_id`,`subject_id`),
  KEY `semester_id` (`semester_id`),
  KEY `subject_id` (`subject_id`),
  KEY `lms_sheet_signature_fk` (`signature_id`),
  CONSTRAINT `lms_grade_sheets_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_grade_sheets_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_grade_sheets_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `lms_subjects` (`id`),
  CONSTRAINT `lms_sheet_signature_fk` FOREIGN KEY (`signature_id`) REFERENCES `signature_records` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`status` in ('DRAFT','LOCKED','UNLOCKED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_grade_sheets`
--

/*!40000 ALTER TABLE `lms_grade_sheets` DISABLE KEYS */;
INSERT INTO `lms_grade_sheets` VALUES
('143b076b-696f-4b8d-9a8d-f3ee439012b1','SG4755fd0c142b','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','0cb0a543-187a-4c19-971a-9faddfff7e20','Acceptance 4755fd0c142b','LOCKED',7,'39efacad-9a02-4d74-8148-bdacdb1b766b',NULL,NULL,NULL),
('23faf39b-9e40-43bf-b1ee-b25e25897802','SG8d9d0b6a76f1','2dbc0bf8-9f35-4492-9f14-31d0076162a1','e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9','Acceptance 8d9d0b6a76f1','LOCKED',7,'2e9e9f7d-0b47-466c-9aad-934bcba6dbb1',NULL,NULL,NULL),
('2ede1937-1cfb-4e04-a485-987fff22452c','12A1','TERM-2026-HK1','4968843f-6c08-449d-84db-203f49e7243d','Sổ kiểm thử định danh','DRAFT',1,NULL,NULL,NULL,NULL),
('4ff672ae-0bf1-44a0-88d3-a5d041facd2a','12A1','TERM-2026-HK1','3f628d50-684b-4ee6-b834-0b25c4480431','Sổ kiểm thử định danh','DRAFT',1,NULL,NULL,NULL,NULL),
('54692305-c868-45a5-b134-c072e1057325','SGe0cb2d8f1853','a97ae90a-490f-4797-84ec-863288503a35','2df999a0-34c7-4d9c-b2e7-7e946ebb1e51','Acceptance e0cb2d8f1853','LOCKED',7,'6930b77d-ce91-4d3f-a4a5-8a534ed74cfc',NULL,NULL,NULL),
('b58ed637-f761-4d0f-8f41-9e339dcdbd46','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','b1797774-6f21-4918-8bf5-aa32c181194e','Flutter sổ điểm fixture','DRAFT',2,NULL,NULL,NULL,NULL),
('ccb126e0-859c-4409-94fc-020ff97ca205','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','79af579a-c9c8-4028-97a9-89fb29c5ce5e','Flutter sổ điểm fixture','DRAFT',2,NULL,NULL,NULL,NULL),
('SHEET-12A1-MATH','12A1','TERM-2026-HK1','SUB-MATH','Toán 12A1 - Học kỳ 1','DRAFT',3,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `lms_grade_sheets` ENABLE KEYS */;

--
-- Table structure for table `lms_grades`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_grades` (
  `id` varchar(36) NOT NULL,
  `sheet_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `tx1` decimal(4,2) NOT NULL,
  `tx2` decimal(4,2) NOT NULL,
  `exempt_tx2` tinyint(1) NOT NULL DEFAULT 0,
  `midterm` decimal(4,2) NOT NULL,
  `final_exam` decimal(4,2) NOT NULL,
  `average_score` decimal(3,1) NOT NULL,
  `academic_rank` varchar(20) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `sheet_id` (`sheet_id`,`student_code`),
  KEY `student_code` (`student_code`),
  CONSTRAINT `lms_grades_ibfk_1` FOREIGN KEY (`sheet_id`) REFERENCES `lms_grade_sheets` (`id`),
  CONSTRAINT `lms_grades_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`tx1` between 0 and 10),
  CONSTRAINT `CONSTRAINT_2` CHECK (`tx2` between 0 and 10),
  CONSTRAINT `CONSTRAINT_3` CHECK (`midterm` between 0 and 10),
  CONSTRAINT `CONSTRAINT_4` CHECK (`final_exam` between 0 and 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_grades`
--

/*!40000 ALTER TABLE `lms_grades` DISABLE KEYS */;
INSERT INTO `lms_grades` VALUES
('03e8dead-3e2e-42cd-af8b-8710527a7ffa','23faf39b-9e40-43bf-b1ee-b25e25897802','SGB8D9D0B6A76F1',7.00,7.00,0,7.00,7.00,7.0,'KHA',0),
('4df6e05d-4bdc-410b-b0ae-5269cf275fa8','143b076b-696f-4b8d-9a8d-f3ee439012b1','SGA4755FD0C142B',9.25,8.00,0,8.00,8.00,8.2,'GIOI',2),
('601490df-c775-421b-a6a1-011407be8010','54692305-c868-45a5-b134-c072e1057325','SGBE0CB2D8F1853',7.00,7.00,0,7.00,7.00,7.0,'KHA',0),
('68cc7cfb-5e2d-4a1e-ac5e-ac2d0e122837','SHEET-12A1-MATH','HS003',8.00,0.00,1,8.00,8.00,8.0,'GIOI',0),
('874fbc7d-12cc-40c6-8154-84e1ecb73024','b58ed637-f761-4d0f-8f41-9e339dcdbd46','FS1797902882076161',9.25,8.00,0,8.00,9.00,8.6,'GIOI',1),
('8ee7b365-1e95-410a-b9ef-ada50cab76f5','54692305-c868-45a5-b134-c072e1057325','SGAE0CB2D8F1853',9.25,8.00,0,8.00,8.00,8.2,'GIOI',2),
('a3ba4623-024b-40b9-99ae-4a37e4daefdd','SHEET-12A1-MATH','HS001',9.15,8.00,0,8.50,9.00,8.7,'GIOI',3),
('b0256fcd-e40e-4b7e-a4ee-f7b119a96f9d','2ede1937-1cfb-4e04-a485-987fff22452c','HS001',8.00,8.00,0,8.00,8.00,8.0,'GIOI',0),
('b0faaa14-6431-4910-b9e5-6f72bd8fbb09','143b076b-696f-4b8d-9a8d-f3ee439012b1','SGB4755FD0C142B',7.00,7.00,0,7.00,7.00,7.0,'KHA',0),
('c7967de2-c1f3-4539-9d65-3863a6d86d9b','4ff672ae-0bf1-44a0-88d3-a5d041facd2a','HS001',8.00,8.00,0,8.00,8.00,8.0,'GIOI',0),
('cababa75-607b-485a-8a42-d9c127b163ec','ccb126e0-859c-4409-94fc-020ff97ca205','FS1797900663691735',9.25,8.00,0,8.00,9.00,8.6,'GIOI',1),
('eb21256a-5a8e-416f-a197-6e60da2a8887','23faf39b-9e40-43bf-b1ee-b25e25897802','SGA8D9D0B6A76F1',9.25,8.00,0,8.00,8.00,8.2,'GIOI',2),
('ed72056b-8af2-4728-bd2e-e6d34fcbb31d','SHEET-12A1-MATH','HS002',7.50,7.00,0,6.50,6.50,6.7,'KHA',0),
('f90614cf-6944-47f5-9c11-4325ea6e3eca','SHEET-12A1-MATH','HS004',4.50,4.00,0,4.50,4.50,4.4,'YEU',0);
/*!40000 ALTER TABLE `lms_grades` ENABLE KEYS */;

--
-- Table structure for table `lms_invoices`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_invoices` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `title` varchar(200) NOT NULL,
  `amount` decimal(14,2) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ISSUED',
  `created_by` varchar(80) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `class_id` (`class_id`,`semester_id`,`student_code`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `lms_invoices_ibfk_1` FOREIGN KEY (`class_id`, `semester_id`, `student_code`) REFERENCES `lms_enrolments` (`class_id`, `semester_id`, `student_code`),
  CONSTRAINT `lms_invoices_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`amount` > 0),
  CONSTRAINT `CONSTRAINT_2` CHECK (`status` in ('ISSUED','PAID_INTERNAL'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_invoices`
--

/*!40000 ALTER TABLE `lms_invoices` DISABLE KEYS */;
INSERT INTO `lms_invoices` VALUES
('1dc43385-8794-44a2-b4b6-3a18005d6ce4','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','FS1797902882076161','Khoản thu nội bộ fixture',100000.50,'PAID_INTERNAL','fl_1797902882076161_b',1),
('90245274-74f5-49cf-aadf-51b0e8ddd331','12A1','TERM-2026-HK1','HS001','Khoản thu kiểm thử 1797900421',125000.00,'PAID_INTERNAL','hieu_truong_01',1),
('e36284bf-eec4-4e3a-82a5-575dca9714c4','12A1','TERM-2026-HK1','HS001','Khoản thu kiểm thử 1797902547',125000.00,'PAID_INTERNAL','hieu_truong_01',1),
('e41ae124-f46b-434a-858b-6bccd12a2792','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','FS1797900663691735','Khoản thu nội bộ fixture',100000.50,'PAID_INTERNAL','fl_1797900663691735_b',1),
('f9b56c08-35b3-4265-95a0-7db3f8c1589f','12A1','TERM-2026-HK1','HS001','Khoản thu kiểm thử 1797899365',125000.00,'PAID_INTERNAL','hieu_truong_01',1),
('INV-12A1-HS001','12A1','TERM-2026-HK1','HS001','Học phí học kỳ 1',1500000.00,'ISSUED','hieu_truong_01',0);
/*!40000 ALTER TABLE `lms_invoices` ENABLE KEYS */;

--
-- Table structure for table `lms_leaves`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_leaves` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `from_date` date NOT NULL,
  `to_date` date NOT NULL,
  `reason` varchar(2000) NOT NULL,
  `maker_username` varchar(80) NOT NULL,
  `checker_username` varchar(80) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `class_id` (`class_id`,`semester_id`,`student_code`),
  KEY `maker_username` (`maker_username`),
  KEY `checker_username` (`checker_username`),
  CONSTRAINT `lms_leaves_ibfk_1` FOREIGN KEY (`class_id`, `semester_id`, `student_code`) REFERENCES `lms_enrolments` (`class_id`, `semester_id`, `student_code`),
  CONSTRAINT `lms_leaves_ibfk_2` FOREIGN KEY (`maker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_leaves_ibfk_3` FOREIGN KEY (`checker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`to_date` >= `from_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_leaves`
--

/*!40000 ALTER TABLE `lms_leaves` DISABLE KEYS */;
INSERT INTO `lms_leaves` VALUES
('0892939e-e829-4229-be99-c5515711f77a','12A1','TERM-2026-HK1','HS001','2026-12-22','2026-12-22','Kiểm thử đơn nghỉ staging','ph_nguyen_van_hai','gv_kiem_pho_ht_01','APPROVED',1),
('28af4706-62c5-41fc-9cd6-3dd678206b0f','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','FS1797902882076161','2026-12-22','2026-12-23','Đơn fixture','fl_1797902882076161_p','fl_1797902882076161_t','APPROVED',1),
('6ea56f5f-e38b-4d4e-be0d-93dc0d46873a','12A1','TERM-2026-HK1','HS001','2026-12-22','2026-12-22','Kiểm thử đơn nghỉ staging','ph_nguyen_van_hai','gv_kiem_pho_ht_01','APPROVED',1),
('84d5ca47-abae-4b6f-a500-cd078d3a0bcf','12A1','TERM-2026-HK1','HS001','2026-12-22','2026-12-22','Kiểm thử đơn nghỉ staging','ph_nguyen_van_hai','gv_kiem_pho_ht_01','APPROVED',1),
('940cea80-1b13-4314-993f-65d21d0b0a0d','12A1','TERM-2026-HK1','HS001','2026-12-22','2026-12-22','Kiểm thử đơn nghỉ staging','ph_nguyen_van_hai','gv_kiem_pho_ht_01','APPROVED',1),
('c9d1cf49-8873-4341-8060-ed4f1dc2fbca','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','FS1797900663691735','2026-12-22','2026-12-23','Đơn fixture','fl_1797900663691735_p','fl_1797900663691735_t','APPROVED',1);
/*!40000 ALTER TABLE `lms_leaves` ENABLE KEYS */;

--
-- Table structure for table `lms_materials`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_materials` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `title` varchar(200) NOT NULL,
  `content` text NOT NULL,
  `resource_url` varchar(1000) DEFAULT NULL,
  `created_by` varchar(80) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `class_id` (`class_id`),
  KEY `semester_id` (`semester_id`),
  KEY `subject_id` (`subject_id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `lms_materials_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_materials_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_materials_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `lms_subjects` (`id`),
  CONSTRAINT `lms_materials_ibfk_4` FOREIGN KEY (`created_by`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_materials`
--

/*!40000 ALTER TABLE `lms_materials` DISABLE KEYS */;
INSERT INTO `lms_materials` VALUES
('18be4503-7390-464f-961d-13ed142b0f94','12A1','TERM-2026-HK1','SUB-MATH','Học liệu acceptance 1797900421','Tài liệu kiểm thử có lưu DB','https://example.com/lesson','gv_kiem_pho_ht_01',0),
('29ce3b2b-9ef2-4e48-ac09-40f2c9c34914','12A1','TERM-2026-HK1','SUB-MATH','Học liệu acceptance 1797902547','Tài liệu kiểm thử có lưu DB','https://example.com/lesson','gv_kiem_pho_ht_01',0),
('9247bd05-b09b-4c46-955e-9774509a5238','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','b1797774-6f21-4918-8bf5-aa32c181194e','Học liệu fixture','Bài học fixture thật','https://example.org/fixture','fl_1797902882076161_t',0),
('a37c8448-8534-40d5-b0f1-411cbd6cd015','12A1','TERM-2026-HK1','SUB-MATH','Học liệu acceptance 1797899365','Tài liệu kiểm thử có lưu DB','https://example.com/lesson','gv_kiem_pho_ht_01',0),
('bb006dd7-a5f0-431c-9375-f64d98819efa','12A1','TERM-2026-HK1','SUB-MATH','Học liệu acceptance 1797902069','Tài liệu kiểm thử có lưu DB','https://example.com/lesson','gv_kiem_pho_ht_01',0),
('f6909556-9092-4fba-a515-b401f00fae1b','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','79af579a-c9c8-4028-97a9-89fb29c5ce5e','Học liệu fixture','Bài học fixture thật','https://example.org/fixture','fl_1797900663691735_t',0),
('MAT-12A1-01','12A1','TERM-2026-HK1','SUB-MATH','Ôn tập Toán học kỳ 1','Học sinh giải các bài tập ôn tập và trình bày lời giải trong phần nộp bài.',NULL,'gv_kiem_pho_ht_01',0);
/*!40000 ALTER TABLE `lms_materials` ENABLE KEYS */;

--
-- Table structure for table `lms_messages`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_messages` (
  `id` varchar(36) NOT NULL,
  `sender_username` varchar(80) NOT NULL,
  `recipient_username` varchar(80) NOT NULL,
  `subject` varchar(200) NOT NULL,
  `content` text NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `read_at` timestamp NULL DEFAULT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `sender_username` (`sender_username`),
  KEY `lms_messages_recipient` (`recipient_username`,`created_at`),
  CONSTRAINT `lms_messages_ibfk_1` FOREIGN KEY (`sender_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_messages_ibfk_2` FOREIGN KEY (`recipient_username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_messages`
--

/*!40000 ALTER TABLE `lms_messages` DISABLE KEYS */;
INSERT INTO `lms_messages` VALUES
('2128ded9-c338-43ea-bc15-b364d7318ddb','hs_nguyen_an_12a1','gv_kiem_pho_ht_01','Kiểm thử tin nhắn','Tin nhắn chỉ thuộc fixture staging.','2026-12-22 01:22:29','2026-12-22 01:22:29',1),
('4a9eb214-2f5e-4a4d-b987-371c467fdb17','case_test_1797902542','case_test_1797902542','Định danh người nhận','Dữ liệu fixture mới.','2026-12-22 01:22:24','2026-12-22 01:22:24',1),
('962eeb97-85fb-404f-8aa9-d0b75359cc53','case_test_1797902064','case_test_1797902064','Định danh người nhận','Dữ liệu fixture mới.','2026-12-22 01:14:26','2026-12-22 01:14:26',1),
('97eebcc6-ffa6-4fab-8b0e-4b14c954b4a8','fl_1797902882076161_s','fl_1797902882076161_t','Tin fixture','Trao đổi học tập','2026-12-22 01:28:04','2026-12-22 01:28:04',1),
('b7726bd2-7627-494a-8309-67ef1820f703','fl_1797900663691735_s','fl_1797900663691735_t','Tin fixture','Trao đổi học tập','2026-12-22 00:51:06','2026-12-22 00:51:06',1),
('d719238c-ca0b-4b18-bc22-5acbf6cafe9f','hs_nguyen_an_12a1','gv_kiem_pho_ht_01','Kiểm thử tin nhắn','Tin nhắn chỉ thuộc fixture staging.','2026-12-22 00:47:03','2026-12-22 00:47:03',1),
('e0a7561d-d706-4faa-a5d8-f9a4570aa36a','hs_nguyen_an_12a1','gv_kiem_pho_ht_01','Kiểm thử tin nhắn','Tin nhắn chỉ thuộc fixture staging.','2026-12-22 00:29:26','2026-12-22 00:29:26',1);
/*!40000 ALTER TABLE `lms_messages` ENABLE KEYS */;

--
-- Table structure for table `lms_notices`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_notices` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) DEFAULT NULL,
  `title` varchar(200) NOT NULL,
  `content` text NOT NULL,
  `created_by` varchar(80) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `class_id` (`class_id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `lms_notices_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_notices_ibfk_2` FOREIGN KEY (`created_by`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_notices`
--

/*!40000 ALTER TABLE `lms_notices` DISABLE KEYS */;
INSERT INTO `lms_notices` VALUES
('0d678313-510b-4e92-a7a0-4d6c7a498ebb','FL1797902882076161','Thông báo fixture','Nội dung fixture','fl_1797902882076161_t','2026-12-22 01:28:04',0),
('3a3acb98-c538-46d0-bc17-96c9419021d7','12A1','Thông báo staging 1797899365','Đã kiểm thử lưu thông báo.','gv_kiem_pho_ht_01','2026-12-22 00:29:26',0),
('5a0f960d-8729-4a05-bfd0-a105b560a81a','FL1797900663691735','Thông báo fixture','Nội dung fixture','fl_1797900663691735_t','2026-12-22 00:51:06',0),
('85fcf132-6335-4cb5-a145-4da1205d330c','12A1','Thông báo staging 1797902547','Đã kiểm thử lưu thông báo.','gv_kiem_pho_ht_01','2026-12-22 01:22:29',0),
('cdc7ebee-5fb5-46f4-8c57-6d7d69916ad7','12A1','Thông báo staging 1797900421','Đã kiểm thử lưu thông báo.','gv_kiem_pho_ht_01','2026-12-22 00:47:03',0),
('NOTICE-01',NULL,'Chào mừng học kỳ mới','Dữ liệu học vụ mới độc lập, bảo toàn dữ liệu cũ.','hieu_truong_01','2026-12-22 00:29:11',0);
/*!40000 ALTER TABLE `lms_notices` ENABLE KEYS */;

--
-- Table structure for table `lms_payment_intents`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_payment_intents` (
  `id` varchar(36) NOT NULL,
  `invoice_id` varchar(36) NOT NULL,
  `maker_username` varchar(80) NOT NULL,
  `checker_username` varchar(80) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `receipt_code` varchar(80) DEFAULT NULL,
  `confirmed_at` timestamp NULL DEFAULT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `invoice_id` (`invoice_id`),
  KEY `maker_username` (`maker_username`),
  KEY `checker_username` (`checker_username`),
  CONSTRAINT `lms_payment_intents_ibfk_1` FOREIGN KEY (`invoice_id`) REFERENCES `lms_invoices` (`id`),
  CONSTRAINT `lms_payment_intents_ibfk_2` FOREIGN KEY (`maker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_payment_intents_ibfk_3` FOREIGN KEY (`checker_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`checker_username` is null or `checker_username` <> `maker_username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_payment_intents`
--

/*!40000 ALTER TABLE `lms_payment_intents` DISABLE KEYS */;
INSERT INTO `lms_payment_intents` VALUES
('09624915-5d35-43ef-aa7f-d1fa9d912163','1dc43385-8794-44a2-b4b6-3a18005d6ce4','fl_1797902882076161_p','fl_1797902882076161_b','CONFIRMED','INT-9bd74b35-a48a-4b99-b2e4-d200d59a8a90','2026-12-22 01:28:04',1),
('163e67f5-cd10-4b2f-b9c9-bffaf063458d','90245274-74f5-49cf-aadf-51b0e8ddd331','ph_nguyen_van_hai','hieu_truong_01','CONFIRMED','INT-f5932148-c116-4bc8-870e-90c5bf6bb5c9','2026-12-22 00:47:03',1),
('3e246de4-2308-4d26-96c1-b3004f777c96','e41ae124-f46b-434a-858b-6bccd12a2792','fl_1797900663691735_p','fl_1797900663691735_b','CONFIRMED','INT-7675c798-aa66-4251-bfe6-e3c92b9a5c6d','2026-12-22 00:51:06',1),
('5f21763f-c708-4918-aab6-79389c2b7faa','f9b56c08-35b3-4265-95a0-7db3f8c1589f','ph_nguyen_van_hai','hieu_truong_01','CONFIRMED','INT-e59fdc45-f012-4f9e-a5ec-71c76ad82ea6','2026-12-22 00:29:26',1),
('cfc6d214-0541-4874-961d-6d7ec0c6377f','e36284bf-eec4-4e3a-82a5-575dca9714c4','ph_nguyen_van_hai','hieu_truong_01','CONFIRMED','INT-d07417eb-55a0-4281-96d8-bd05c3706f95','2026-12-22 01:22:29',1);
/*!40000 ALTER TABLE `lms_payment_intents` ENABLE KEYS */;

--
-- Table structure for table `lms_semesters`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_semesters` (
  `id` varchar(36) NOT NULL,
  `year_id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'OPEN',
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `year_id` (`year_id`),
  CONSTRAINT `lms_semesters_ibfk_1` FOREIGN KEY (`year_id`) REFERENCES `lms_years` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`end_date` >= `start_date`),
  CONSTRAINT `CONSTRAINT_2` CHECK (`status` in ('OPEN','CLOSED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_semesters`
--

/*!40000 ALTER TABLE `lms_semesters` DISABLE KEYS */;
INSERT INTO `lms_semesters` VALUES
('02b30801-0da8-4b23-ba97-8f3cd3b61ac2','71ce8588-81ba-4244-a45a-10ce1ac8a55a','HK1 acceptance','2027-08-01','2028-01-31','OPEN',0),
('0348c45b-0ced-4a34-84aa-93b9d2bba4f5','6f86f587-ff45-4307-96b3-4fff160fa092','HK1 acceptance','2027-08-01','2028-01-31','OPEN',0),
('0440453d-56a6-45d1-b488-7cf4a3e6e382','38b2b0d6-3c5e-4798-b0ba-b69175cc8e67','HK1 acceptance','2027-08-01','2028-01-31','OPEN',0),
('144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','7b522715-28aa-40c9-88ac-0a535e4c3eda','Flutter kỳ thử','2026-01-01','2027-01-31','OPEN',0),
('1bb4adc6-f881-441c-9142-9872e3c3f524','4111e0b5-77e7-406c-9604-e225f54b9c6d','HK1 acceptance','2027-08-01','2028-01-31','OPEN',0),
('2dbc0bf8-9f35-4492-9f14-31d0076162a1','78cde65f-35a7-474d-8068-5e3c4ac036f2','HK1 signing acceptance','2027-08-01','2028-01-31','OPEN',0),
('46e01b44-93ed-4911-bf37-4a4dcee936d6','7c72389d-3459-48dc-8707-a1621a6e484d','Native device term 1797949854670','2026-01-01','2027-12-31','OPEN',0),
('989962c3-78ce-4216-9609-1a62c3681dd1','14a32772-0c0e-4914-a143-41c9e28cc556','Calendar semester edited','2027-08-01','2028-01-31','OPEN',1),
('a552800e-f1d9-48ab-8907-acff4181ae41','ce0fbedd-3b53-4e56-804f-06b01c8e48ee','Học kỳ fixture thiết bị','2026-01-01','2026-12-31','OPEN',0),
('a97ae90a-490f-4797-84ec-863288503a35','54934d1b-501c-42bc-89a1-5c290648a2dc','HK1 signing acceptance','2027-08-01','2028-01-31','OPEN',0),
('b1fe5de5-73cf-40d4-89ae-5de9a6756c05','3ff57f66-4900-46ca-917b-3831b56fe743','HK1 signing acceptance','2027-08-01','2028-01-31','OPEN',0),
('fd339536-edf3-4b59-b440-ae50fd46ff10','355aa92a-99b8-4858-9bb0-7a4067d63198','Flutter kỳ thử','2026-01-01','2027-01-31','OPEN',0),
('TERM-2026-HK1','YR-2026','Học kỳ 1','2026-08-01','2027-01-31','OPEN',0);
/*!40000 ALTER TABLE `lms_semesters` ENABLE KEYS */;

--
-- Table structure for table `lms_subjects`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_subjects` (
  `id` varchar(36) NOT NULL,
  `code` varchar(30) NOT NULL,
  `name` varchar(150) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_subjects`
--

/*!40000 ALTER TABLE `lms_subjects` DISABLE KEYS */;
INSERT INTO `lms_subjects` VALUES
('0cb0a543-187a-4c19-971a-9faddfff7e20','SG4755fd0c142b','Môn ký staging 4755fd0c142b',0),
('2df999a0-34c7-4d9c-b2e7-7e946ebb1e51','SGe0cb2d8f1853','Môn ký staging e0cb2d8f1853',0),
('3f628d50-684b-4ee6-b834-0b25c4480431','ID1797902064','Kiểm thử định danh',0),
('4968843f-6c08-449d-84db-203f49e7243d','ID1797902542','Kiểm thử định danh',0),
('6418c7f0-7668-49ac-aa45-87394e756637','T1797899365','Môn kiểm thử',0),
('79af579a-c9c8-4028-97a9-89fb29c5ce5e','FP1797900663691735','Môn Flutter fixture',0),
('7b9336b0-52b8-465b-a982-5cd38b66114d','T1797902547','Môn kiểm thử',0),
('b1797774-6f21-4918-8bf5-aa32c181194e','FP1797902882076161','Môn Flutter fixture',0),
('b3a335ff-23d1-4b34-99dc-8d61cd12d58d','T1797900421','Môn kiểm thử',0),
('bd5fb665-0276-41db-ad67-3c91e8f307d3','NAT1797900845811','Môn Native đã sửa',1),
('cfdcde69-bec1-4a2e-b580-57f13d761723','NDEV1797949854670','Môn thiết bị Native',0),
('e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9','SG8d9d0b6a76f1','Môn ký staging 8d9d0b6a76f1',0),
('eb976cd4-3a21-4193-bd4b-447ef6c49b37','NAT1797902816600','Môn Native đã sửa',1),
('ef992cb6-a676-461a-8a8b-03cd2382253c','FDb0fbb250d203','Môn fixture thiết bị',0),
('f20f6cfc-d08d-48bb-a8eb-07aa6948fc64','T1797902069','Môn kiểm thử',0),
('SUB-MATH','MATH','Toán',0),
('SUB-PHYS','PHYS','Vật lý',0);
/*!40000 ALTER TABLE `lms_subjects` ENABLE KEYS */;

--
-- Table structure for table `lms_submissions`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_submissions` (
  `id` varchar(36) NOT NULL,
  `assignment_id` varchar(36) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `content` text NOT NULL,
  `attempt_no` int(11) NOT NULL,
  `submitted_at` timestamp NOT NULL,
  `is_late` tinyint(1) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'SUBMITTED',
  `score` decimal(4,2) DEFAULT NULL,
  `effective_score` decimal(4,2) DEFAULT NULL,
  `graded_by` varchar(80) DEFAULT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `assignment_id` (`assignment_id`,`student_code`,`attempt_no`),
  KEY `student_code` (`student_code`),
  KEY `graded_by` (`graded_by`),
  CONSTRAINT `lms_submissions_ibfk_1` FOREIGN KEY (`assignment_id`) REFERENCES `lms_assignments` (`id`),
  CONSTRAINT `lms_submissions_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`),
  CONSTRAINT `lms_submissions_ibfk_3` FOREIGN KEY (`graded_by`) REFERENCES `accounts` (`username`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`score` is null or `score` between 0 and 10)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_submissions`
--

/*!40000 ALTER TABLE `lms_submissions` DISABLE KEYS */;
INSERT INTO `lms_submissions` VALUES
('39bac010-44b0-4f20-a3f1-4b325842a5fc','69f57e45-7568-478d-a81b-2806424551f9','HS001','Lời giải kiểm thử từ học sinh.',1,'2026-12-22 00:29:26',1,'GRADED',8.50,7.65,'gv_kiem_pho_ht_01',1),
('71ffef2f-e213-452f-98e0-fd60dea481f5','0249e757-e03f-47c3-847a-b96269aacd18','FS1797902882076161','Lời giải fixture từ Dart client',1,'2026-12-22 01:28:04',0,'GRADED',9.00,9.00,'fl_1797902882076161_t',1),
('75456585-2f60-4647-b508-70bc079ecc0e','4cc67de9-dfae-4b79-a80c-ae167b43f75e','FS1797900663691735','Lời giải fixture từ Dart client',1,'2026-12-22 00:51:06',0,'GRADED',9.00,9.00,'fl_1797900663691735_t',1),
('b9363e2f-2394-4a2a-829a-6ff6635db61f','9cf5728a-37a9-4fee-9d53-32064e94e56c','HS001','Lời giải kiểm thử từ học sinh.',1,'2026-12-22 01:22:28',1,'GRADED',8.50,7.65,'gv_kiem_pho_ht_01',1),
('d56f4c20-a24e-4ea0-9f04-36dde4268372','ba9b868a-ff7d-491a-9059-81fec02d478a','HS001','Lời giải kiểm thử từ học sinh.',1,'2026-12-22 01:14:30',1,'GRADED',8.50,7.65,'gv_kiem_pho_ht_01',1),
('fcf25ae1-f21f-49f7-bcf6-3dabbae69bb9','aa43ac1f-885a-4668-a841-3bc0de34e513','HS001','Lời giải kiểm thử từ học sinh.',1,'2026-12-22 00:47:02',1,'GRADED',8.50,7.65,'gv_kiem_pho_ht_01',1);
/*!40000 ALTER TABLE `lms_submissions` ENABLE KEYS */;

--
-- Table structure for table `lms_teacher_assignments`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_teacher_assignments` (
  `id` varchar(36) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'ACTIVE',
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `username` varchar(80) NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `class_id` (`class_id`,`semester_id`,`subject_id`,`username`),
  KEY `semester_id` (`semester_id`),
  KEY `subject_id` (`subject_id`),
  KEY `username` (`username`),
  CONSTRAINT `lms_teacher_assignments_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_teacher_assignments_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_teacher_assignments_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `lms_subjects` (`id`),
  CONSTRAINT `lms_teacher_assignments_ibfk_4` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_teacher_assignments`
--

/*!40000 ALTER TABLE `lms_teacher_assignments` DISABLE KEYS */;
INSERT INTO `lms_teacher_assignments` VALUES
('0227082d-37f6-485f-8128-8396713a31ae','ACTIVE','SG4755fd0c142b','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','0cb0a543-187a-4c19-971a-9faddfff7e20','sign_teacher_4755fd0c142b',0),
('032652bb-caa6-4637-b8ae-daa646c2ddad','ACTIVE','SG8d9d0b6a76f1','2dbc0bf8-9f35-4492-9f14-31d0076162a1','e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9','sign_teacher_8d9d0b6a76f1',0),
('10bc1266-773e-491b-bf91-4e6650bc001d','ACTIVE','FDb0fbb250d203','a552800e-f1d9-48ab-8907-acff4181ae41','ef992cb6-a676-461a-8a8b-03cd2382253c','fd_b0fbb250d203_teacher',0),
('27827fb8-a014-4db8-86f4-87e532521ea9','ACTIVE','NATIVE_DEVICE_1797949854670','46e01b44-93ed-4911-bf37-4a4dcee936d6','cfdcde69-bec1-4a2e-b580-57f13d761723','native_device_1797949854670',0),
('4ae976ec-87c6-45df-874e-6e6f081051ef','ACTIVE','12A1','TERM-2026-HK1','SUB-MATH','gv_kiem_pho_ht_01',0),
('601010aa-740b-4718-86ab-346f8ccda376','ACTIVE','12A1','TERM-2026-HK1','4968843f-6c08-449d-84db-203f49e7243d','case_test_1797902542',0),
('85569c8c-8f1b-4018-82ee-885c2b30f341','ACTIVE','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','b1797774-6f21-4918-8bf5-aa32c181194e','fl_1797902882076161_t',0),
('99df0076-29c1-4d67-afcf-a3794d74b049','ACTIVE','12A1','TERM-2026-HK1','3f628d50-684b-4ee6-b834-0b25c4480431','case_test_1797902064',0),
('b3007592-1c2f-4d9d-a2b7-17c0d4354e1b','ACTIVE','10A1','TERM-2026-HK1','SUB-MATH','gv_kiem_pho_ht_01',0),
('e00b3a49-de3b-4225-b2e0-dcc60f19ae39','ACTIVE','11A2','TERM-2026-HK1','SUB-PHYS','gv_thinh_giang_01',0),
('e3004198-8633-4878-b681-937149cbb3bc','ACTIVE','SGe0cb2d8f1853','a97ae90a-490f-4797-84ec-863288503a35','2df999a0-34c7-4d9c-b2e7-7e946ebb1e51','sign_teacher_e0cb2d8f1853',0),
('ef9f065f-af29-4f0e-9288-2ccef5927354','ACTIVE','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','79af579a-c9c8-4028-97a9-89fb29c5ce5e','fl_1797900663691735_t',0);
/*!40000 ALTER TABLE `lms_teacher_assignments` ENABLE KEYS */;

--
-- Table structure for table `lms_timetable`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_timetable` (
  `id` varchar(36) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  `semester_id` varchar(36) NOT NULL,
  `subject_id` varchar(36) NOT NULL,
  `teacher_username` varchar(80) NOT NULL,
  `weekday` int(11) NOT NULL,
  `start_period` int(11) NOT NULL,
  `end_period` int(11) NOT NULL,
  `room` varchar(80) NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'DRAFT',
  `signature_id` varchar(36) DEFAULT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `class_id` (`class_id`),
  KEY `subject_id` (`subject_id`),
  KEY `teacher_username` (`teacher_username`),
  KEY `lms_timetable_collision` (`semester_id`,`weekday`,`start_period`,`end_period`),
  KEY `lms_timetable_signature_fk` (`signature_id`),
  CONSTRAINT `lms_timetable_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `lms_classes` (`id`),
  CONSTRAINT `lms_timetable_ibfk_2` FOREIGN KEY (`semester_id`) REFERENCES `lms_semesters` (`id`),
  CONSTRAINT `lms_timetable_ibfk_3` FOREIGN KEY (`subject_id`) REFERENCES `lms_subjects` (`id`),
  CONSTRAINT `lms_timetable_ibfk_4` FOREIGN KEY (`teacher_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `lms_timetable_signature_fk` FOREIGN KEY (`signature_id`) REFERENCES `signature_records` (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`weekday` between 1 and 7),
  CONSTRAINT `CONSTRAINT_2` CHECK (`start_period` between 1 and 12),
  CONSTRAINT `CONSTRAINT_3` CHECK (`end_period` between `start_period` and 12)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_timetable`
--

/*!40000 ALTER TABLE `lms_timetable` DISABLE KEYS */;
INSERT INTO `lms_timetable` VALUES
('01ad7111-4c06-43b2-85b6-3ebfde4c567e','12A1','TERM-2026-HK1','3f628d50-684b-4ee6-b834-0b25c4480431','case_test_1797902064',1,2,2,'IDENTITY-1797902064','DRAFT',NULL,0),
('03ffc29a-2c0a-4c09-9ff3-ea4b0722639f','12A1','TERM-2026-HK1','SUB-MATH','gv_kiem_pho_ht_01',1,1,1,'STAGING-1797900421','DRAFT',NULL,0),
('358b02a8-2e7c-4b98-9753-84f2e1851742','12A1','TERM-2026-HK1','SUB-MATH','gv_kiem_pho_ht_01',7,12,12,'STAGING-1797899365','DRAFT',NULL,0),
('3734a2b9-3a70-4c39-a570-cd1b4f12ae9f','12A1','TERM-2026-HK1','SUB-MATH','gv_kiem_pho_ht_01',1,4,4,'STAGING-1797902547','DRAFT',NULL,0),
('49d57a90-df5f-45e1-850c-aa5d5754a15f','SG8d9d0b6a76f1','2dbc0bf8-9f35-4492-9f14-31d0076162a1','e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9','sign_teacher_8d9d0b6a76f1',7,12,12,'SIGN-8d9d0b6a76f1','APPROVED','7edcaf8a-b493-4aae-8bad-556233b228e5',1),
('6843a8cf-f0ed-4dfe-aa7c-73364dfea267','SG4755fd0c142b','b1fe5de5-73cf-40d4-89ae-5de9a6756c05','0cb0a543-187a-4c19-971a-9faddfff7e20','sign_teacher_4755fd0c142b',7,12,12,'SIGN-4755fd0c142b','APPROVED','60a6a311-f5c3-44fa-99d9-6985489c2925',1),
('693467d4-0392-4928-95ff-451c5340001b','FL1797900663691735','fd339536-edf3-4b59-b440-ae50fd46ff10','79af579a-c9c8-4028-97a9-89fb29c5ce5e','fl_1797900663691735_t',1,1,2,'FL1797900663691735','DRAFT',NULL,0),
('7903336d-8433-4147-a729-e94c4a3cf723','FL1797902882076161','144f1a0f-31c0-4b02-bb4d-ae6e9957a9f4','b1797774-6f21-4918-8bf5-aa32c181194e','fl_1797902882076161_t',1,1,2,'FL1797902882076161','DRAFT',NULL,0),
('dca3bce6-1a96-44d7-b9fe-9ce125ab60c4','12A1','TERM-2026-HK1','4968843f-6c08-449d-84db-203f49e7243d','case_test_1797902542',1,3,3,'IDENTITY-1797902542','DRAFT',NULL,0),
('f50e5124-33df-45da-88e4-ffb3bc67d3b2','SGe0cb2d8f1853','a97ae90a-490f-4797-84ec-863288503a35','2df999a0-34c7-4d9c-b2e7-7e946ebb1e51','sign_teacher_e0cb2d8f1853',7,12,12,'SIGN-e0cb2d8f1853','APPROVED','ab4596a7-79d2-4d86-afce-c573715ecab6',1);
/*!40000 ALTER TABLE `lms_timetable` ENABLE KEYS */;

--
-- Table structure for table `lms_years`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `lms_years` (
  `id` varchar(36) NOT NULL,
  `name` varchar(100) NOT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `version` bigint(20) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `CONSTRAINT_1` CHECK (`end_date` >= `start_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lms_years`
--

/*!40000 ALTER TABLE `lms_years` DISABLE KEYS */;
INSERT INTO `lms_years` VALUES
('06b08750-3184-4f48-a224-cba5d0119b1e','Native probe updated 1797900845811','2026-01-01','2027-12-31',1),
('14a32772-0c0e-4914-a143-41c9e28cc556','Calendar fixture 1797902545','2027-08-01','2028-07-31',0),
('355aa92a-99b8-4858-9bb0-7a4067d63198','Flutter fixture 1797900663691735','2026-01-01','2027-12-31',0),
('38b2b0d6-3c5e-4798-b0ba-b69175cc8e67','Acceptance 1797900421','2027-08-01','2028-07-31',0),
('3e16cc97-c5c6-48e6-9c2c-7305cf928616','Native device 1797949055948','2026-01-01','2027-12-31',0),
('3ff57f66-4900-46ca-917b-3831b56fe743','SIGN-4755fd0c142b','2027-08-01','2028-07-31',0),
('4111e0b5-77e7-406c-9604-e225f54b9c6d','Acceptance 1797899365','2027-08-01','2028-07-31',0),
('54934d1b-501c-42bc-89a1-5c290648a2dc','SIGN-e0cb2d8f1853','2027-08-01','2028-07-31',0),
('6f86f587-ff45-4307-96b3-4fff160fa092','Acceptance 1797902547','2027-08-01','2028-07-31',0),
('71ce8588-81ba-4244-a45a-10ce1ac8a55a','Acceptance 1797902069','2027-08-01','2028-07-31',0),
('78cde65f-35a7-474d-8068-5e3c4ac036f2','SIGN-8d9d0b6a76f1','2027-08-01','2028-07-31',0),
('7b522715-28aa-40c9-88ac-0a535e4c3eda','Flutter fixture 1797902882076161','2026-01-01','2027-12-31',0),
('7c72389d-3459-48dc-8707-a1621a6e484d','Native device 1797949854670','2026-01-01','2027-12-31',0),
('ce0fbedd-3b53-4e56-804f-06b01c8e48ee','Device fixture b0fbb250d203','2026-01-01','2026-12-31',0),
('e87c6143-054b-4a9c-88d1-3b55c44e4603','Native probe updated 1797902816600','2026-01-01','2027-12-31',1),
('YR-2026','2026-2027','2026-08-01','2027-07-31',0);
/*!40000 ALTER TABLE `lms_years` ENABLE KEYS */;

--
-- Table structure for table `login_attempt_windows`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `login_attempt_windows` (
  `client_address` varchar(80) NOT NULL,
  `window_start` bigint(20) NOT NULL,
  `attempts` int(11) NOT NULL,
  PRIMARY KEY (`client_address`,`window_start`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `login_attempt_windows`
--

/*!40000 ALTER TABLE `login_attempt_windows` DISABLE KEYS */;
INSERT INTO `login_attempt_windows` VALUES
('127.0.0.1',29965904,2);
/*!40000 ALTER TABLE `login_attempt_windows` ENABLE KEYS */;

--
-- Table structure for table `mfa_credentials`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `mfa_credentials` (
  `username` varchar(80) NOT NULL,
  `encrypted_secret` varchar(512) NOT NULL,
  `period_seconds` int(11) NOT NULL DEFAULT 60 CHECK (`period_seconds` = 60),
  `last_used_step` bigint(20) NOT NULL DEFAULT -1,
  PRIMARY KEY (`username`),
  CONSTRAINT `mfa_credentials_ibfk_1` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mfa_credentials`
--

/*!40000 ALTER TABLE `mfa_credentials` DISABLE KEYS */;
INSERT INTO `mfa_credentials` VALUES
('case_test_1797902064','XqGgSBLRwA2hMAWw/4RA5fEOs6avl27Xoi0L25xhmmGsQmLKaXb36nI/lZK4NAuC',60,29965034),
('case_test_1797902542','o5ywxGGgIeupbrO2USmqC7317HBriGHlNZJ6l3uUKWSyO2vTE6SKTFOhyPz5ymhM',60,29965042),
('fd_b0fbb250d203_parent','+ya65Q016tjuoE1LSeBQxFVMFIS+lxu5QIXIsZR51gMYYuvfcJy5W7lyQ5wOfnEk',60,29965847),
('fd_b0fbb250d203_student','QpM5zumLxdI2ofGjxL5cN5qXt2SKaFYsKwtS7E4oAvfnmc7AQll0+fJRFulTHaXB',60,29965847),
('fd_b0fbb250d203_teacher','FD4yEfKthth85q1yR0fbleKfGpUDYKuAHxY+Bm7muJm5hZ0sc+DCxJNYOAxQfc8s',60,29965847),
('fixed_test_1797899365','VhX06eMmS5NeFyn8vw/1l1IoAbG42s1EMuxTar/UdPE8waqZc/AEgxOb9mWYVBXV',60,-1),
('fixed_test_1797900421','1awwqJUM5wFNmOhKsqlq1JcqX8Yw6h3M7oak9KA50+TBgMt8d5aWb5aI5LpjbYVB',60,-1),
('fixed_test_1797902069','oXCxOAhltcshw4r86AN+ZsEE9x5AGRX6ppvi8dE5SiHK0cNiTK89W9ZwFTs1fB/Z',60,-1),
('fixed_test_1797902547','lM2s1ouPqoOMdKgOsPbIlByJ59Dbaa9vYu9r4YgGv5YTTaLq7xEy5Ax3WHi0TAoX',60,-1),
('fl_1797900663691735_b','pyTjXU5QV5CDL4lYP1xALpl57wyeDb1VXUdc2qW0E9xlddR3cXHnDDAzgUjjzagw',60,29965011),
('fl_1797900663691735_p','EzA+fLAu/3QRqq2nf6TtFY0G0Wqdjld2usXp0/9B7WnT48P3uqS+ajymxLvcECLe',60,29965011),
('fl_1797900663691735_s','1J613jBSjSkyirbP/uYcz+VH8S12uvT6M0tXUsgAqN5SyMZmSv7cCnjZk4tGBfsm',60,29965011),
('fl_1797900663691735_t','99MUZzsM88T/8cNE5l6OvtKaFg5vLi05TX5YWVCknwSg/jWHBlDS4XWsedpaT+fi',60,29965011),
('fl_1797902882076161_b','pIpaw9Fv9c0MUvvcuYVNghOBjtdiIa7p1QDopGTxdTXKov9FJCPbv85nZzrZgMpH',60,29965048),
('fl_1797902882076161_p','qQWaQE9COW0K/+2Rrjlh1fgS9598Vv5SRrXhBAo0q6I2x4Iawo1RuI3Db1DdtZn7',60,29965048),
('fl_1797902882076161_s','auHqUlJ/btBARWjSi7dCFXxrXqmptVZvosZGGB4nbwbBLS1gKMAxKuHguEuch1m6',60,29965048),
('fl_1797902882076161_t','IJ01WaOxsRvF3N+cC6XuFFvc7mODFudcjDPALUjyVa/bZI+b16zf8px98h+Iul87',60,29965048),
('gv_kiem_pho_ht_01','6JBzlNRFJ419z1XrqYjHCNiGV6VZORUBaKN6uvS8/E0qscLzSUe5zrqC2oJzKRUe',60,29965050),
('gv_thinh_giang_01','ZlVYpuoYN9PZrTkaJ6HJDrqWdAH1eGonyBjCVC/lOkwAONbjGmZfs+LyYt1yr9KG',60,29965049),
('hieu_truong_01','wt64iVuW7leQmD6sfpmIpdypUZtqWj//M7NgfVg34BKWuZsjDv7w3KF7xOuP6vPX',60,29965044),
('history_test_1797900497','i8yCT+BOVMVJ6HRAJIQ/S+cSVES6ZuLEs94rwTt2eWSzBpIP11bspc4ntstpaEVJ',60,29965008),
('hs_nguyen_an_12a1','FxCXiKt5aJcdUW6mOJm6inQZ7dqYZaK1iUzejnRuCFak3JhbfiHT1/0XUOs/F0xu',60,29965904),
('native_device_1797949055948','41cCA2Xe4ykW4Y3UTIsZ+UJWcZ8XYx/JobIMfhZIVobkhoOPTKerJc2blOC9E6SE',60,29965818),
('native_device_1797949854670','1JNKsKtg93BQiXRJ4Irt2YcKg6mMxO4SiIHNh7ZRk16/jiCxqLXAVM018LinyRsm',60,29965832),
('native_probe_1797900845811','NeAj92plKvUAFUBOMqRDQSFbDpWblthK6n0FEc8HGhplpfnrZtRCADKerg8sBkgG',60,-1),
('native_probe_1797902816600','q8Gku9Dt3IufbkAXP7fA2rsau+8DS052ytaDbxhJUjxnr9gDS60Sbfiv/pz3xxQT',60,-1),
('ph_nguyen_van_hai','mXzKFR0pXC2uuJl0RwpyM4RwFHTVV8/D/s5CFxfNPkHO1lkgGqh1hjOXPrtYzh/G',60,29965049),
('sign_board_4755fd0c142b','TFQR2Ku1jlygEATbToWHnFMZJvLbNwNN0K6VFfPeE4eyH84iNgL+A9KrsPHUAuHQ',60,29965778),
('sign_board_8d9d0b6a76f1','OyoR7DgCybObeJ0ZOOKtAYcPk+RZ4UTaU8jkvE6LHehz3mff0zkJnjG+nZby4gQC',60,29965752),
('sign_board_e0cb2d8f1853','UYlGHucijGgn7QEN1cwny6Y0cAETfHm+ljWJM2jMVH7RwxVlCjM8/2Q4Yy76AGop',60,29965772),
('sign_student_4755fd0c142b','B8L3SycGdrg2aZ3wvRiOY4LhttmXUcFBSHqV+bRwWkSdTSCbtFL/gcmZa8zAe5wn',60,29965775),
('sign_student_8d9d0b6a76f1','hfOc4edalVgNemIERxUlo3mZvewYxmu6nQrZ9oCImWF1Jwhr6V7Xjy2yNhSEtro8',60,29965749),
('sign_student_e0cb2d8f1853','nhE8Q4xe80WJStb+4FoDTL1bj3a8D52iGYhxZyCUG8Ltg/mG0tvU84CBabODQsRi',60,29965769),
('sign_teacher_4755fd0c142b','qcaUYp502xhCzcaSDsOMEsMZZ7p0OvUZSHpLIeGwxGssetNZ/fcxPGkrTNsiWyi4',60,29965778),
('sign_teacher_8d9d0b6a76f1','plfczFh27t4C+kTpGd2sH1p+ruTQgjvg3pY05TtnGRgr1RXTAg5Ffwg1cubyIyTS',60,29965752),
('sign_teacher_e0cb2d8f1853','7tUwm0Np2csWb8YsIAyCB2s60mQ9/YPm4TKRfF7EZPv1sdMNbcrZs2Xl7MGcOHvb',60,29965772);
/*!40000 ALTER TABLE `mfa_credentials` ENABLE KEYS */;

--
-- Table structure for table `signature_challenges`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `signature_challenges` (
  `id` varchar(36) NOT NULL,
  `username` varchar(80) NOT NULL,
  `action` varchar(40) NOT NULL,
  `target_id` varchar(80) NOT NULL,
  `payload_hash` char(64) NOT NULL,
  `payload_json` mediumtext NOT NULL,
  `target_version` bigint(20) NOT NULL,
  `expires_at` timestamp NOT NULL,
  `consumed` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `signature_challenges_owner` (`username`,`created_at`),
  CONSTRAINT `signature_challenges_ibfk_1` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `signature_challenges`
--

/*!40000 ALTER TABLE `signature_challenges` DISABLE KEYS */;
INSERT INTO `signature_challenges` VALUES
('0c110003-bd82-4d52-b470-8d1ea29d7123','sign_board_e0cb2d8f1853','APPEAL_APPROVE','6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','1b8cae24220e3ce8be9eda75a30ae0178d8fdd4438f0183d6f6f7cf8d3feb1e5','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_e0cb2d8f1853\",\"challengeId\":\"0c110003-bd82-4d52-b470-8d1ea29d7123\",\"expiresAt\":\"2026-12-22T13:33:01.650585200Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:31:01.650585200Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"sheet_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\",\"maker_username\":\"sign_teacher_e0cb2d8f1853\",\"reason\":\"Phúc khảo fixture e0cb2d8f1853\",\"sheet_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},\"sheet\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":\"a16812e0-3699-4232-85fa-0d775ff6d367\",\"status\":\"LOCKED\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\",\"version\":0},\"targetId\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\"}',0,'2026-12-22 13:33:01',1,'2026-12-22 13:31:01'),
('12a8965f-9304-4528-b104-5514fe5e9d32','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','1562e95063c806e187dd057b27e68c9797d0d3959f4c527b07def22cbfa3fb5b','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"12a8965f-9304-4528-b104-5514fe5e9d32\",\"expiresAt\":\"2026-12-22T13:13:00.603509300Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:11:00.603509300Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":3},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}',3,'2026-12-22 13:13:00',1,'2026-12-22 13:11:00'),
('2534e33e-796e-4078-9202-8823084b9ccf','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','f5cd9809572722feff7b51ff3ae83c46080b9a542c763fb0161b8a274cb105f0','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"2534e33e-796e-4078-9202-8823084b9ccf\",\"expiresAt\":\"2026-12-22T13:14:00.797047600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:12:00.797047600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":\"sign_teacher_8d9d0b6a76f1\",\"unlock_until\":\"2026-12-23T13:11:02Z\",\"unlocked_student_code\":\"SGA8D9D0B6A76F1\",\"version\":6},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":6},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}',6,'2026-12-22 13:14:00',1,'2026-12-22 13:12:00'),
('2a51faa6-cebf-4a01-ab36-407220751e12','sign_board_4755fd0c142b','APPEAL_APPROVE','30f76b49-add3-4c40-b863-981ed6114e05','1a6fc8e0513c9503511d54355fb0e6e756c3ee74561a586300fee816aec662ca','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_4755fd0c142b\",\"challengeId\":\"2a51faa6-cebf-4a01-ab36-407220751e12\",\"expiresAt\":\"2026-12-22T13:39:01.377739600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:37:01.377739600Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"sheet_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"30f76b49-add3-4c40-b863-981ed6114e05\",\"maker_username\":\"sign_teacher_4755fd0c142b\",\"reason\":\"Phúc khảo fixture 4755fd0c142b\",\"sheet_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},\"sheet\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":\"f8d2da89-3336-4cf9-9450-ae13c30e4d4b\",\"status\":\"LOCKED\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"30f76b49-add3-4c40-b863-981ed6114e05\",\"version\":0},\"targetId\":\"30f76b49-add3-4c40-b863-981ed6114e05\"}',0,'2026-12-22 13:39:01',1,'2026-12-22 13:37:01'),
('393c00c6-d5d9-40a9-94d0-de00aa3444cf','sign_board_e0cb2d8f1853','TIMETABLE_APPROVE','f50e5124-33df-45da-88e4-ffb3bc67d3b2','07166b12c13069944337a1b74f8aea2d577d2aa49645f5636cac355965a2b7d0','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_e0cb2d8f1853\",\"challengeId\":\"393c00c6-d5d9-40a9-94d0-de00aa3444cf\",\"expiresAt\":\"2026-12-22T13:34:01.309022Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:32:01.309022Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"end_period\":12,\"id\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\",\"room\":\"SIGN-e0cb2d8f1853\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"teacher_username\":\"sign_teacher_e0cb2d8f1853\",\"version\":0,\"weekday\":7},\"target_id\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\",\"version\":0},\"targetId\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\"}',0,'2026-12-22 13:34:01',1,'2026-12-22 13:32:01'),
('55dc3bb8-0854-4e15-a424-d5078e1808b5','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','e3b3e586d18a8c2415c67f8de015c08afe09bce2a7064f64f7bbb39021ac9cd7','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"55dc3bb8-0854-4e15-a424-d5078e1808b5\",\"expiresAt\":\"2026-12-22T13:11:02.197141Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:09:02.197141Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":2},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}',2,'2026-12-22 13:11:02',0,'2026-12-22 13:09:02'),
('57c745c8-67b9-40e8-851a-620fc383dfa2','sign_board_8d9d0b6a76f1','APPEAL_APPROVE','23de1318-23b2-49c7-8a28-84f1f0a462f6','d5b3c2b5f8f46224ab8acc7c28ab23c6fcf75bcde6b354943acbdc5d8b3e9569','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_8d9d0b6a76f1\",\"challengeId\":\"57c745c8-67b9-40e8-851a-620fc383dfa2\",\"expiresAt\":\"2026-12-22T13:13:01.866978800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:11:01.866978800Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"sheet_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\",\"maker_username\":\"sign_teacher_8d9d0b6a76f1\",\"reason\":\"Phúc khảo fixture 8d9d0b6a76f1\",\"sheet_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},\"sheet\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":\"ed052522-1578-48e1-bf69-4b9b6b14ceb5\",\"status\":\"LOCKED\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\",\"version\":0},\"targetId\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\"}',0,'2026-12-22 13:13:01',1,'2026-12-22 13:11:01'),
('5e625d41-f171-45da-a1e6-fed2a15f33d7','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','93e8fce3b24514d73f781debe9c052d427c41fd67d5bee49180befa7623cf7e3','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"5e625d41-f171-45da-a1e6-fed2a15f33d7\",\"expiresAt\":\"2026-12-22T13:33:00.545534800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:31:00.545534800Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":3},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}',3,'2026-12-22 13:33:00',1,'2026-12-22 13:31:00'),
('669ab6cf-6c1a-4df4-92fd-d2eae8ce3462','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','191a5deb72737100a1be25f36fa9e347a1af4112943703c1a8f706c686063f20','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"669ab6cf-6c1a-4df4-92fd-d2eae8ce3462\",\"expiresAt\":\"2026-12-22T13:37:01.677873900Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:35:01.677873900Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":2},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}',2,'2026-12-22 13:37:01',0,'2026-12-22 13:35:01'),
('6fc0e692-60cb-4489-9630-6d046529df39','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','9cb25d8ac665093b4910cf0231b3a8f9f5246c7e9526daeea0ea9797b1e270fa','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"6fc0e692-60cb-4489-9630-6d046529df39\",\"expiresAt\":\"2026-12-22T13:31:01.703214700Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:29:01.703214700Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":2},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}',2,'2026-12-22 13:31:01',0,'2026-12-22 13:29:01'),
('82e0b6e7-4ba6-47e5-8874-d3db554386ff','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','1d715456ff52c8c2079419c325eef8b8c649b376ba2bbb4e838bf311482af639','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"82e0b6e7-4ba6-47e5-8874-d3db554386ff\",\"expiresAt\":\"2026-12-22T13:37:01.753512800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:35:01.753512800Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":2},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}',2,'2026-12-22 13:37:01',0,'2026-12-22 13:35:01'),
('8dc94219-ee2a-48a6-a842-bb9a2f3c6ff8','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','1edf9006dbdd4890d14b0bc2a0bbf77f74f238aa1615518e927e321d523999d7','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"8dc94219-ee2a-48a6-a842-bb9a2f3c6ff8\",\"expiresAt\":\"2026-12-22T13:31:01.786483200Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:29:01.786483200Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":2},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}',2,'2026-12-22 13:31:01',0,'2026-12-22 13:29:01'),
('93af5fe9-c215-43a4-8a21-3a7746042cf3','sign_board_8d9d0b6a76f1','TIMETABLE_APPROVE','49d57a90-df5f-45e1-850c-aa5d5754a15f','f7cbfb835bf7dc02a3e85e826349d0d1fe18d3cfa0422cd6de20ca040e353f40','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_8d9d0b6a76f1\",\"challengeId\":\"93af5fe9-c215-43a4-8a21-3a7746042cf3\",\"expiresAt\":\"2026-12-22T13:14:01.940884400Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:12:01.940884400Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"end_period\":12,\"id\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\",\"room\":\"SIGN-8d9d0b6a76f1\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"teacher_username\":\"sign_teacher_8d9d0b6a76f1\",\"version\":0,\"weekday\":7},\"target_id\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\",\"version\":0},\"targetId\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\"}',0,'2026-12-22 13:14:01',1,'2026-12-22 13:12:01'),
('aa6c4e86-824b-4cee-94d0-d33142db0801','sign_board_4755fd0c142b','TIMETABLE_APPROVE','6843a8cf-f0ed-4dfe-aa7c-73364dfea267','bb22d02a6399382789d17d33fac5a8224be84d0b162fb3b3152e25db73ffd92f','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_4755fd0c142b\",\"challengeId\":\"aa6c4e86-824b-4cee-94d0-d33142db0801\",\"expiresAt\":\"2026-12-22T13:40:01.189021300Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:38:01.189021300Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SG4755fd0c142b\",\"end_period\":12,\"id\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\",\"room\":\"SIGN-4755fd0c142b\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"teacher_username\":\"sign_teacher_4755fd0c142b\",\"version\":0,\"weekday\":7},\"target_id\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\",\"version\":0},\"targetId\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\"}',0,'2026-12-22 13:40:01',1,'2026-12-22 13:38:01'),
('b390c8f6-c411-442e-9cc0-c5bd4e3b2c1d','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','e868bcb15b5fc354f095f60a798ddbfabb0fd8fac3d447db870d49a31c6c4e38','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"b390c8f6-c411-442e-9cc0-c5bd4e3b2c1d\",\"expiresAt\":\"2026-12-22T13:34:00.496571900Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:32:00.496571900Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":\"sign_teacher_e0cb2d8f1853\",\"unlock_until\":\"2026-12-23T13:31:02Z\",\"unlocked_student_code\":\"SGAE0CB2D8F1853\",\"version\":6},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":6},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}',6,'2026-12-22 13:34:00',1,'2026-12-22 13:32:00'),
('e04c121a-1993-495f-9a83-a5f32b146c75','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','a8b248322b78e2d4e4934156027bc202b2863dc636109de7f71b27e0de6b57f9','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"e04c121a-1993-495f-9a83-a5f32b146c75\",\"expiresAt\":\"2026-12-22T13:39:00.504523600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:37:00.504523600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":3},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}',3,'2026-12-22 13:39:00',1,'2026-12-22 13:37:00'),
('e69cc159-f280-439c-85fc-78d9fd94cbf0','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','c0f82b1e3090fca6a96dcfe5ea2114e9c113554a65761fcebbf17fb9910ee7a0','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"e69cc159-f280-439c-85fc-78d9fd94cbf0\",\"expiresAt\":\"2026-12-22T13:40:00.532361600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:38:00.532361600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":\"sign_teacher_4755fd0c142b\",\"unlock_until\":\"2026-12-23T13:37:01Z\",\"unlocked_student_code\":\"SGA4755FD0C142B\",\"version\":6},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":6},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}',6,'2026-12-22 13:40:00',1,'2026-12-22 13:38:00'),
('f629a336-e5c4-4a25-a8cc-9f933d68c466','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','74d06fb5c69bf58359d83fab09554befd23f4d4de02794cec31a41de66916043','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"f629a336-e5c4-4a25-a8cc-9f933d68c466\",\"expiresAt\":\"2026-12-22T13:11:02.266676800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:09:02.266676800Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8\",\"tx2\":\"8\",\"version\":0},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":2},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":2},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}',2,'2026-12-22 13:11:02',0,'2026-12-22 13:09:02');
/*!40000 ALTER TABLE `signature_challenges` ENABLE KEYS */;

--
-- Table structure for table `signature_records`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `signature_records` (
  `id` varchar(36) NOT NULL,
  `challenge_id` varchar(36) NOT NULL,
  `username` varchar(80) NOT NULL,
  `action` varchar(40) NOT NULL,
  `target_id` varchar(80) NOT NULL,
  `payload_json` mediumtext NOT NULL,
  `payload_hash` char(64) NOT NULL,
  `signature_base64` text NOT NULL,
  `certificate_base64` text NOT NULL,
  `certificate_fingerprint` char(64) NOT NULL,
  `algorithm` varchar(40) NOT NULL,
  `provider_assurance` varchar(80) NOT NULL,
  `signed_at` timestamp NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `challenge_id` (`challenge_id`),
  KEY `username` (`username`),
  KEY `signature_records_target` (`action`,`target_id`,`signed_at`),
  CONSTRAINT `signature_records_ibfk_1` FOREIGN KEY (`challenge_id`) REFERENCES `signature_challenges` (`id`),
  CONSTRAINT `signature_records_ibfk_2` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `signature_records`
--

/*!40000 ALTER TABLE `signature_records` DISABLE KEYS */;
INSERT INTO `signature_records` VALUES
('0d015097-a561-4193-a766-c5cebf5ed8a3','2a51faa6-cebf-4a01-ab36-407220751e12','sign_board_4755fd0c142b','APPEAL_APPROVE','30f76b49-add3-4c40-b863-981ed6114e05','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_4755fd0c142b\",\"challengeId\":\"2a51faa6-cebf-4a01-ab36-407220751e12\",\"expiresAt\":\"2026-12-22T13:39:01.377739600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:37:01.377739600Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"sheet_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"30f76b49-add3-4c40-b863-981ed6114e05\",\"maker_username\":\"sign_teacher_4755fd0c142b\",\"reason\":\"Phúc khảo fixture 4755fd0c142b\",\"sheet_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},\"sheet\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":\"f8d2da89-3336-4cf9-9450-ae13c30e4d4b\",\"status\":\"LOCKED\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"30f76b49-add3-4c40-b863-981ed6114e05\",\"version\":0},\"targetId\":\"30f76b49-add3-4c40-b863-981ed6114e05\"}','1a6fc8e0513c9503511d54355fb0e6e756c3ee74561a586300fee816aec662ca','fgtfnAWaPpsYEsCsXX/nYJPZM5LMzpSXcCMi+tXuxC7LpOQT3p0S9zf6CkTnE0MFtvNpyva6D5L8sLzTxRgmMINdDWQVaEAKugeccTs6idbqfIBVPRIRHc1dnO0/JP4PL6y+n/km1EwEWf8Y+vWFktRQQvuiySxi6meUpd1MdB9zoCJJWbVXa1yPrnEgmr4ZSco5eTiyNxrwoU64WO0TzM1WCSwa98/oeo4LIEFG9v2rkpuW6wXLn/W6rbRhO/7vPfkfMb3aXyLwyTgCG9Zk5Y9tLXbHzrN38gb0lA9nhdTj7iqLsW1kUINsXzFPp8WCxv1zHLMM9OJMDkMHOAjoyor1uiX+J2SEnZcF+mBLtNOoNpQoH/+PTaiY1xJiA+aQpXDTzwoGnxWml+8dms7LufplA6nRrRWEPPK88/Mr6psTmO+2b1V1dE+bKxCmncSnKyP15cWDCbmQW4gA9OEW3zaISIQ7Zkhr0es+IkmqijaAK8zvu+rhg13wrllieqa6','MIIEbDCCAtSgAwIBAgIIRmzmHW2MXckwDQYJKoZIhvcNAQELBQAwXjEZMBcGA1UEChMQRGV2ZWxvcG1lbnQgT25seTEZMBcGA1UECxMQSXNvbGF0ZWQgU3RhZ2luZzEmMCQGA1UEAxMdQXV0aFNoaWVsZCBEZXZlbG9wbWVudCBTZXJ2ZXIwHhcNMjYxMjIyMTMwMDQzWhcNMjcxMjIyMTMwMDQzWjBeMRkwFwYDVQQKExBEZXZlbG9wbWVudCBPbmx5MRkwFwYDVQQLExBJc29sYXRlZCBTdGFnaW5nMSYwJAYDVQQDEx1BdXRoU2hpZWxkIERldmVsb3BtZW50IFNlcnZlcjCCAaIwDQYJKoZIhvcNAQEBBQADggGPADCCAYoCggGBAN1dgqi+aK21S2ZwzzxjAe/xHB40+m/Mwzh5i7JYnoG9kyvltxiLOerT1qPnNN5M8tse+vYGaG4OI81X0mewg8UAYtVtBQeMdKV9ltZpMqVQgifXCEuvzAanyjo10zSvhKXBQpQQpEnBY+ckGA8PJZRghBHz+AC+fW5arYWvd0oeznetQFcxZUswI0yFY4pSQm0oXF5cUpfWXiS4VgzLR2l+Pq9t6FsLDOuBJ3DAvFCegSqgyRAXh4FgzQJr0iZtG8nj9M9oV1kr6hLXVXKuw1Wqx43SjzCy7ePgelMiAC4tVhFDMNEuJ006VdGPmm8xX7Pptu7qiW9FCqrTGdy0vaadpJRcg6VnNk0poWEPkj4BK+s36Wd4t9cIvjRpVudSQpT2X/huNVgfB1tncdvABnu25VePOi/Pzsk6yHSsf5YngpBCrRxhhJY2rXpBp85MKLF+0CSZLrK9ImH8wdFQrZXMgHV1Go+jaUSOGcL15ZfXOD2CsF02LQIy2dvUnRTvpwIDAQABoy4wLDAdBgNVHQ4EFgQUxFlaU5Ha4xfGMIskm4fQKY+mmpUwCwYDVR0PBAQDAgeAMA0GCSqGSIb3DQEBCwUAA4IBgQDPaXAVkkMkUg/bgYtNl0Jin+3sEn0bAQg15xMvhGsJwUgofrh2suM298WYCtTY3AhVFjCIaQV6XZhACCQ2H9HnpIMygNsRk1uwPVCnQFQ1+uztaQ9BIPajKYL4Vtm7wKgViNF2E6xLy0JkthyCJwaf7tv+1aO1HEfsrmFNyyp4DAmfG8FwWGHkGHShcNRLqzNV9qGqqvEBoJp8+ItCEEVRVbOM6BngHapF7EN31cz7v/mFU2dLqm0yvsOdpuUmeD9ML0uopYDIdCMWXp26CvVsNLM6UA3SwgIeqVAgH+NFUx0KNnyn/gOSzE/5hKPlYOz5LNBiRZ+39EsdoNHbglqazyRLPXMg25DknxML5YGPvBwXNGn8QJnHP6RYSJTYHHE5ry0UwL13hx1nh/0czK2MrlV3zAGVKkVAFM4ZkvXWEHCkd0PxS5ma7usYhTqvnMHisDDldzuWIDjhpwtsNVrepstmggsforlOAKosupSxg5xlI9pIozR1NrUceGDWtXQ=','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:37:01'),
('2e9e9f7d-0b47-466c-9aad-934bcba6dbb1','2534e33e-796e-4078-9202-8823084b9ccf','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"2534e33e-796e-4078-9202-8823084b9ccf\",\"expiresAt\":\"2026-12-22T13:14:00.797047600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:12:00.797047600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":\"sign_teacher_8d9d0b6a76f1\",\"unlock_until\":\"2026-12-23T13:11:02Z\",\"unlocked_student_code\":\"SGA8D9D0B6A76F1\",\"version\":6},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":6},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}','f5cd9809572722feff7b51ff3ae83c46080b9a542c763fb0161b8a274cb105f0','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:12:01'),
('39efacad-9a02-4d74-8148-bdacdb1b766b','e69cc159-f280-439c-85fc-78d9fd94cbf0','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"e69cc159-f280-439c-85fc-78d9fd94cbf0\",\"expiresAt\":\"2026-12-22T13:40:00.532361600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:38:00.532361600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":\"sign_teacher_4755fd0c142b\",\"unlock_until\":\"2026-12-23T13:37:01Z\",\"unlocked_student_code\":\"SGA4755FD0C142B\",\"version\":6},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":6},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:38:00'),
('5df7e29f-0d43-4ba4-a2bb-5b86bc6d761e','0c110003-bd82-4d52-b470-8d1ea29d7123','sign_board_e0cb2d8f1853','APPEAL_APPROVE','6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_e0cb2d8f1853\",\"challengeId\":\"0c110003-bd82-4d52-b470-8d1ea29d7123\",\"expiresAt\":\"2026-12-22T13:33:01.650585200Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:31:01.650585200Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"sheet_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\",\"maker_username\":\"sign_teacher_e0cb2d8f1853\",\"reason\":\"Phúc khảo fixture e0cb2d8f1853\",\"sheet_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},\"sheet\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":\"a16812e0-3699-4232-85fa-0d775ff6d367\",\"status\":\"LOCKED\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\",\"version\":0},\"targetId\":\"6bbf34a2-cf7c-4c56-aa3f-4039d6103c9a\"}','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:31:02'),
('60a6a311-f5c3-44fa-99d9-6985489c2925','aa6c4e86-824b-4cee-94d0-d33142db0801','sign_board_4755fd0c142b','TIMETABLE_APPROVE','6843a8cf-f0ed-4dfe-aa7c-73364dfea267','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_4755fd0c142b\",\"challengeId\":\"aa6c4e86-824b-4cee-94d0-d33142db0801\",\"expiresAt\":\"2026-12-22T13:40:01.189021300Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:38:01.189021300Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SG4755fd0c142b\",\"end_period\":12,\"id\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\",\"room\":\"SIGN-4755fd0c142b\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"teacher_username\":\"sign_teacher_4755fd0c142b\",\"version\":0,\"weekday\":7},\"target_id\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\",\"version\":0},\"targetId\":\"6843a8cf-f0ed-4dfe-aa7c-73364dfea267\"}','bb22d02a6399382789d17d33fac5a8224be84d0b162fb3b3152e25db73ffd92f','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:38:01'),
('6930b77d-ce91-4d3f-a4a5-8a534ed74cfc','b390c8f6-c411-442e-9cc0-c5bd4e3b2c1d','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"b390c8f6-c411-442e-9cc0-c5bd4e3b2c1d\",\"expiresAt\":\"2026-12-22T13:34:00.496571900Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:32:00.496571900Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8.2\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"9.25\",\"tx2\":\"8\",\"version\":2},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"UNLOCKED\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":\"sign_teacher_e0cb2d8f1853\",\"unlock_until\":\"2026-12-23T13:31:02Z\",\"unlocked_student_code\":\"SGAE0CB2D8F1853\",\"version\":6},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":6},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}','e868bcb15b5fc354f095f60a798ddbfabb0fd8fac3d447db870d49a31c6c4e38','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:32:00'),
('7edcaf8a-b493-4aae-8bad-556233b228e5','93af5fe9-c215-43a4-8a21-3a7746042cf3','sign_board_8d9d0b6a76f1','TIMETABLE_APPROVE','49d57a90-df5f-45e1-850c-aa5d5754a15f','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_8d9d0b6a76f1\",\"challengeId\":\"93af5fe9-c215-43a4-8a21-3a7746042cf3\",\"expiresAt\":\"2026-12-22T13:14:01.940884400Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:12:01.940884400Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"end_period\":12,\"id\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\",\"room\":\"SIGN-8d9d0b6a76f1\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"teacher_username\":\"sign_teacher_8d9d0b6a76f1\",\"version\":0,\"weekday\":7},\"target_id\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\",\"version\":0},\"targetId\":\"49d57a90-df5f-45e1-850c-aa5d5754a15f\"}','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:12:02'),
('a16812e0-3699-4232-85fa-0d775ff6d367','5e625d41-f171-45da-a1e6-fed2a15f33d7','sign_teacher_e0cb2d8f1853','GRADE_SHEET_LOCK','54692305-c868-45a5-b134-c072e1057325','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_e0cb2d8f1853\",\"challengeId\":\"5e625d41-f171-45da-a1e6-fed2a15f33d7\",\"expiresAt\":\"2026-12-22T13:33:00.545534800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:31:00.545534800Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a296e46d-9d04-4743-a6f6-23274f672585\",\"student_code\":\"SGAE0CB2D8F1853\",\"version\":0},{\"id\":\"3925d7f3-4959-4729-8b6e-70d9885c397a\",\"student_code\":\"SGBE0CB2D8F1853\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"8ee7b365-1e95-410a-b9ef-ada50cab76f5\",\"midterm\":\"8\",\"student_code\":\"SGAE0CB2D8F1853\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"601490df-c775-421b-a6a1-011407be8010\",\"midterm\":\"7\",\"student_code\":\"SGBE0CB2D8F1853\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"id\":\"54692305-c868-45a5-b134-c072e1057325\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"title\":\"Acceptance e0cb2d8f1853\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"54692305-c868-45a5-b134-c072e1057325\",\"version\":3},\"targetId\":\"54692305-c868-45a5-b134-c072e1057325\"}','93e8fce3b24514d73f781debe9c052d427c41fd67d5bee49180befa7623cf7e3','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:31:00'),
('ab4596a7-79d2-4d86-afce-c573715ecab6','393c00c6-d5d9-40a9-94d0-de00aa3444cf','sign_board_e0cb2d8f1853','TIMETABLE_APPROVE','f50e5124-33df-45da-88e4-ffb3bc67d3b2','{\"action\":\"TIMETABLE_APPROVE\",\"actor\":\"sign_board_e0cb2d8f1853\",\"challengeId\":\"393c00c6-d5d9-40a9-94d0-de00aa3444cf\",\"expiresAt\":\"2026-12-22T13:34:01.309022Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:32:01.309022Z\",\"snapshot\":{\"action\":\"TIMETABLE_APPROVE\",\"record\":{\"class_id\":\"SGe0cb2d8f1853\",\"end_period\":12,\"id\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\",\"room\":\"SIGN-e0cb2d8f1853\",\"semester_id\":\"a97ae90a-490f-4797-84ec-863288503a35\",\"signature_id\":null,\"start_period\":12,\"status\":\"DRAFT\",\"subject_id\":\"2df999a0-34c7-4d9c-b2e7-7e946ebb1e51\",\"teacher_username\":\"sign_teacher_e0cb2d8f1853\",\"version\":0,\"weekday\":7},\"target_id\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\",\"version\":0},\"targetId\":\"f50e5124-33df-45da-88e4-ffb3bc67d3b2\"}','07166b12c13069944337a1b74f8aea2d577d2aa49645f5636cac355965a2b7d0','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:32:01'),
('da31cfd2-5445-4466-85fa-a38afcbf34ad','57c745c8-67b9-40e8-851a-620fc383dfa2','sign_board_8d9d0b6a76f1','APPEAL_APPROVE','23de1318-23b2-49c7-8a28-84f1f0a462f6','{\"action\":\"APPEAL_APPROVE\",\"actor\":\"sign_board_8d9d0b6a76f1\",\"challengeId\":\"57c745c8-67b9-40e8-851a-620fc383dfa2\",\"expiresAt\":\"2026-12-22T13:13:01.866978800Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:11:01.866978800Z\",\"snapshot\":{\"action\":\"APPEAL_APPROVE\",\"grade\":{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"sheet_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},\"record\":{\"approved_at\":null,\"checker_username\":null,\"id\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\",\"maker_username\":\"sign_teacher_8d9d0b6a76f1\",\"reason\":\"Phúc khảo fixture 8d9d0b6a76f1\",\"sheet_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"signature_id\":null,\"status\":\"PENDING\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},\"sheet\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":\"ed052522-1578-48e1-bf69-4b9b6b14ceb5\",\"status\":\"LOCKED\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":4},\"target_id\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\",\"version\":0},\"targetId\":\"23de1318-23b2-49c7-8a28-84f1f0a462f6\"}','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:11:02'),
('ed052522-1578-48e1-bf69-4b9b6b14ceb5','12a8965f-9304-4528-b104-5514fe5e9d32','sign_teacher_8d9d0b6a76f1','GRADE_SHEET_LOCK','23faf39b-9e40-43bf-b1ee-b25e25897802','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_8d9d0b6a76f1\",\"challengeId\":\"12a8965f-9304-4528-b104-5514fe5e9d32\",\"expiresAt\":\"2026-12-22T13:13:00.603509300Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:11:00.603509300Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"3df5774d-bf50-4e3d-b0b2-85919aebcc5f\",\"student_code\":\"SGA8D9D0B6A76F1\",\"version\":0},{\"id\":\"f0eae695-78f0-4a9e-a85f-ecf85426ae02\",\"student_code\":\"SGB8D9D0B6A76F1\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"eb21256a-5a8e-416f-a197-6e60da2a8887\",\"midterm\":\"8\",\"student_code\":\"SGA8D9D0B6A76F1\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"03e8dead-3e2e-42cd-af8b-8710527a7ffa\",\"midterm\":\"7\",\"student_code\":\"SGB8D9D0B6A76F1\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG8d9d0b6a76f1\",\"id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"semester_id\":\"2dbc0bf8-9f35-4492-9f14-31d0076162a1\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"e566e7f2-77cd-4208-8a9f-3ea67c9a9ca9\",\"title\":\"Acceptance 8d9d0b6a76f1\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\",\"version\":3},\"targetId\":\"23faf39b-9e40-43bf-b1ee-b25e25897802\"}','1562e95063c806e187dd057b27e68c9797d0d3959f4c527b07def22cbfa3fb5b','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:11:01'),
('f8d2da89-3336-4cf9-9450-ae13c30e4d4b','e04c121a-1993-495f-9a83-a5f32b146c75','sign_teacher_4755fd0c142b','GRADE_SHEET_LOCK','143b076b-696f-4b8d-9a8d-f3ee439012b1','{\"action\":\"GRADE_SHEET_LOCK\",\"actor\":\"sign_teacher_4755fd0c142b\",\"challengeId\":\"e04c121a-1993-495f-9a83-a5f32b146c75\",\"expiresAt\":\"2026-12-22T13:39:00.504523600Z\",\"format\":\"AuthShield-LMS-Signature-v1\",\"issuedAt\":\"2026-12-22T13:37:00.504523600Z\",\"snapshot\":{\"action\":\"GRADE_SHEET_LOCK\",\"active_roster\":[{\"id\":\"a44b2e67-9877-40b9-9794-bfc65e0b3415\",\"student_code\":\"SGA4755FD0C142B\",\"version\":0},{\"id\":\"32cf15ad-5f6e-46a4-86dd-5af52004438f\",\"student_code\":\"SGB4755FD0C142B\",\"version\":0}],\"grades\":[{\"academic_rank\":\"GIOI\",\"average_score\":\"8\",\"exempt_tx2\":false,\"final_exam\":\"8\",\"id\":\"4df6e05d-4bdc-410b-b0ae-5269cf275fa8\",\"midterm\":\"8\",\"student_code\":\"SGA4755FD0C142B\",\"tx1\":\"8.25\",\"tx2\":\"8\",\"version\":1},{\"academic_rank\":\"KHA\",\"average_score\":\"7\",\"exempt_tx2\":false,\"final_exam\":\"7\",\"id\":\"b0faaa14-6431-4910-b9e5-6f72bd8fbb09\",\"midterm\":\"7\",\"student_code\":\"SGB4755FD0C142B\",\"tx1\":\"7\",\"tx2\":\"7\",\"version\":0}],\"record\":{\"class_id\":\"SG4755fd0c142b\",\"id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"semester_id\":\"b1fe5de5-73cf-40d4-89ae-5de9a6756c05\",\"signature_id\":null,\"status\":\"DRAFT\",\"subject_id\":\"0cb0a543-187a-4c19-971a-9faddfff7e20\",\"title\":\"Acceptance 4755fd0c142b\",\"unlock_maker_username\":null,\"unlock_until\":null,\"unlocked_student_code\":null,\"version\":3},\"target_id\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\",\"version\":3},\"targetId\":\"143b076b-696f-4b8d-9a8d-f3ee439012b1\"}','a8b248322b78e2d4e4934156027bc202b2863dc636109de7f71b27e0de6b57f9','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','7c3090ce04053ec740f7c9722ff2449a8617666ed4967fe64f8d7dd37769a626','SHA256withRSA','DEVELOPMENT_SELF_SIGNED','2026-12-22 13:37:00');
/*!40000 ALTER TABLE `signature_records` ENABLE KEYS */;

--
-- Table structure for table `spring_session`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `spring_session` (
  `PRIMARY_ID` char(36) NOT NULL,
  `SESSION_ID` char(36) NOT NULL,
  `CREATION_TIME` bigint(20) NOT NULL,
  `LAST_ACCESS_TIME` bigint(20) NOT NULL,
  `MAX_INACTIVE_INTERVAL` int(11) NOT NULL,
  `EXPIRY_TIME` bigint(20) NOT NULL,
  `PRINCIPAL_NAME` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`PRIMARY_ID`),
  UNIQUE KEY `SPRING_SESSION_IX1` (`SESSION_ID`),
  KEY `SPRING_SESSION_IX2` (`EXPIRY_TIME`),
  KEY `SPRING_SESSION_IX3` (`PRINCIPAL_NAME`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `spring_session`
--

/*!40000 ALTER TABLE `spring_session` DISABLE KEYS */;
/*!40000 ALTER TABLE `spring_session` ENABLE KEYS */;

--
-- Table structure for table `spring_session_attributes`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `spring_session_attributes` (
  `SESSION_PRIMARY_ID` char(36) NOT NULL,
  `ATTRIBUTE_NAME` varchar(200) NOT NULL,
  `ATTRIBUTE_BYTES` blob NOT NULL,
  PRIMARY KEY (`SESSION_PRIMARY_ID`,`ATTRIBUTE_NAME`),
  CONSTRAINT `SPRING_SESSION_ATTRIBUTES_FK` FOREIGN KEY (`SESSION_PRIMARY_ID`) REFERENCES `spring_session` (`PRIMARY_ID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `spring_session_attributes`
--

/*!40000 ALTER TABLE `spring_session_attributes` DISABLE KEYS */;
/*!40000 ALTER TABLE `spring_session_attributes` ENABLE KEYS */;

--
-- Table structure for table `student_links`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `student_links` (
  `username` varchar(80) NOT NULL,
  `student_code` varchar(30) NOT NULL,
  `relationship_type` varchar(20) NOT NULL,
  PRIMARY KEY (`username`,`student_code`),
  KEY `student_code` (`student_code`),
  CONSTRAINT `student_links_ibfk_1` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `student_links_ibfk_2` FOREIGN KEY (`student_code`) REFERENCES `students` (`student_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `student_links`
--

/*!40000 ALTER TABLE `student_links` DISABLE KEYS */;
INSERT INTO `student_links` VALUES
('fd_b0fbb250d203_parent','FDAB0FBB250D203','PARENT'),
('fd_b0fbb250d203_student','FDAB0FBB250D203','STUDENT'),
('fl_1797900663691735_p','FS1797900663691735','PARENT'),
('fl_1797900663691735_s','FS1797900663691735','STUDENT'),
('fl_1797902882076161_p','FS1797902882076161','PARENT'),
('fl_1797902882076161_s','FS1797902882076161','STUDENT'),
('hs_nguyen_an_12a1','HS001','STUDENT'),
('ph_nguyen_van_hai','HS001','PARENT'),
('sign_student_4755fd0c142b','SGA4755FD0C142B','STUDENT'),
('sign_student_8d9d0b6a76f1','SGA8D9D0B6A76F1','STUDENT'),
('sign_student_e0cb2d8f1853','SGAE0CB2D8F1853','STUDENT');
/*!40000 ALTER TABLE `student_links` ENABLE KEYS */;

--
-- Table structure for table `students`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `students` (
  `student_code` varchar(30) NOT NULL,
  `full_name` varchar(180) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  PRIMARY KEY (`student_code`),
  UNIQUE KEY `class_id` (`class_id`,`student_code`),
  CONSTRAINT `students_ibfk_1` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `students`
--

/*!40000 ALTER TABLE `students` DISABLE KEYS */;
INSERT INTO `students` VALUES
('FDAB0FBB250D203','Học sinh fixture thiết bị','FDb0fbb250d203'),
('FDBB0FBB250D203','Học sinh fixture thiết bị','FDb0fbb250d203'),
('FS1797900663691735','Học sinh fixture Flutter','FL1797900663691735'),
('FS1797902882076161','Học sinh fixture Flutter','FL1797902882076161'),
('HS001','Nguyễn Hải An','12A1'),
('HS002','Trần Minh Châu','12A1'),
('HS003','Lê Quốc Bảo','12A1'),
('HS004','Phạm Hoàng Long','12A1'),
('SGA4755FD0C142B','Học sinh ký fixture A 4755fd0c142b','SG4755fd0c142b'),
('SGA8D9D0B6A76F1','Học sinh ký fixture A 8d9d0b6a76f1','SG8d9d0b6a76f1'),
('SGAE0CB2D8F1853','Học sinh ký fixture A e0cb2d8f1853','SGe0cb2d8f1853'),
('SGB4755FD0C142B','Học sinh ký fixture B 4755fd0c142b','SG4755fd0c142b'),
('SGB8D9D0B6A76F1','Học sinh ký fixture B 8d9d0b6a76f1','SG8d9d0b6a76f1'),
('SGBE0CB2D8F1853','Học sinh ký fixture B e0cb2d8f1853','SGe0cb2d8f1853'),
('T1797899365','Học sinh kiểm thử','T1797899365'),
('T1797900421','Học sinh kiểm thử','T1797900421'),
('T1797902069','Học sinh kiểm thử','T1797902069'),
('T1797902547','Học sinh kiểm thử','T1797902547');
/*!40000 ALTER TABLE `students` ENABLE KEYS */;

--
-- Table structure for table `teaching_assignments`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `teaching_assignments` (
  `username` varchar(80) NOT NULL,
  `class_id` varchar(30) NOT NULL,
  PRIMARY KEY (`username`,`class_id`),
  KEY `class_id` (`class_id`),
  CONSTRAINT `teaching_assignments_ibfk_1` FOREIGN KEY (`username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `teaching_assignments_ibfk_2` FOREIGN KEY (`class_id`) REFERENCES `classes` (`class_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `teaching_assignments`
--

/*!40000 ALTER TABLE `teaching_assignments` DISABLE KEYS */;
INSERT INTO `teaching_assignments` VALUES
('case_test_1797902064','12A1'),
('case_test_1797902542','12A1'),
('fd_b0fbb250d203_teacher','FDb0fbb250d203'),
('fixed_test_1797899365','T1797899365'),
('fixed_test_1797900421','T1797900421'),
('fixed_test_1797902069','T1797902069'),
('fixed_test_1797902547','T1797902547'),
('fl_1797900663691735_t','FL1797900663691735'),
('fl_1797902882076161_t','FL1797902882076161'),
('gv_kiem_pho_ht_01','10A1'),
('gv_kiem_pho_ht_01','12A1'),
('gv_thinh_giang_01','11A2'),
('history_test_1797900497','12A1'),
('native_device_1797949055948','NATIVE_DEVICE_1797949055948'),
('native_device_1797949854670','NATIVE_DEVICE_1797949854670'),
('native_probe_1797900845811','NATIVE_1797900845811'),
('native_probe_1797902816600','NATIVE_1797902816600'),
('sign_teacher_4755fd0c142b','12A1'),
('sign_teacher_4755fd0c142b','SG4755fd0c142b'),
('sign_teacher_8d9d0b6a76f1','12A1'),
('sign_teacher_8d9d0b6a76f1','SG8d9d0b6a76f1'),
('sign_teacher_e0cb2d8f1853','12A1'),
('sign_teacher_e0cb2d8f1853','SGe0cb2d8f1853');
/*!40000 ALTER TABLE `teaching_assignments` ENABLE KEYS */;

--
-- Table structure for table `totp_issues`
--

/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8mb4 */;
CREATE TABLE `totp_issues` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `admin_username` varchar(80) NOT NULL,
  `target_username` varchar(80) NOT NULL,
  `issued_step` bigint(20) NOT NULL,
  `issued_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `target_username` (`target_username`),
  KEY `totp_issues_rate` (`admin_username`,`issued_step`),
  CONSTRAINT `totp_issues_ibfk_1` FOREIGN KEY (`admin_username`) REFERENCES `accounts` (`username`),
  CONSTRAINT `totp_issues_ibfk_2` FOREIGN KEY (`target_username`) REFERENCES `accounts` (`username`)
) ENGINE=InnoDB AUTO_INCREMENT=109 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `totp_issues`
--

/*!40000 ALTER TABLE `totp_issues` DISABLE KEYS */;
INSERT INTO `totp_issues` VALUES
(1,'admin_root','hs_nguyen_an_12a1',29964622,'2026-12-21 18:22:35'),
(2,'admin_root','hs_nguyen_an_12a1',29964622,'2026-12-21 18:22:36'),
(3,'admin_root','gv_kiem_pho_ht_01',29964622,'2026-12-21 18:22:36'),
(4,'admin_root','hs_nguyen_an_12a1',29964625,'2026-12-21 18:25:00'),
(5,'admin_root','gv_thinh_giang_01',29964625,'2026-12-21 18:25:01'),
(6,'admin_root','ph_nguyen_van_hai',29964625,'2026-12-21 18:25:01'),
(7,'admin_root','gv_kiem_pho_ht_01',29964625,'2026-12-21 18:25:01'),
(8,'admin_root','gv_kiem_pho_ht_01',29964626,'2026-12-21 18:26:00'),
(9,'admin_root','hs_nguyen_an_12a1',29964626,'2026-12-21 18:26:00'),
(10,'admin_root','gv_kiem_pho_ht_01',29964629,'2026-12-21 18:29:39'),
(11,'admin_root','ph_nguyen_van_hai',29964632,'2026-12-21 18:32:04'),
(12,'admin_root','gv_kiem_pho_ht_01',29964989,'2026-12-22 00:29:23'),
(13,'admin_root','hs_nguyen_an_12a1',29964989,'2026-12-22 00:29:23'),
(14,'admin_root','ph_nguyen_van_hai',29964989,'2026-12-22 00:29:23'),
(15,'admin_root','hieu_truong_01',29964989,'2026-12-22 00:29:24'),
(16,'admin_root','gv_kiem_pho_ht_01',29964990,'2026-12-22 00:30:37'),
(17,'admin_root','hieu_truong_01',29964992,'2026-12-22 00:32:12'),
(18,'admin_root','hs_nguyen_an_12a1',29964994,'2026-12-22 00:34:00'),
(19,'admin_root','gv_thinh_giang_01',29964994,'2026-12-22 00:34:01'),
(20,'admin_root','ph_nguyen_van_hai',29964994,'2026-12-22 00:34:01'),
(21,'admin_root','gv_kiem_pho_ht_01',29964994,'2026-12-22 00:34:02'),
(22,'admin_root','gv_kiem_pho_ht_01',29964995,'2026-12-22 00:35:00'),
(23,'admin_root','hs_nguyen_an_12a1',29964995,'2026-12-22 00:35:00'),
(24,'admin_root','gv_kiem_pho_ht_01',29965006,'2026-12-22 00:46:59'),
(25,'admin_root','gv_kiem_pho_ht_01',29965007,'2026-12-22 00:47:00'),
(26,'admin_root','hs_nguyen_an_12a1',29965007,'2026-12-22 00:47:00'),
(27,'admin_root','ph_nguyen_van_hai',29965007,'2026-12-22 00:47:00'),
(28,'admin_root','hieu_truong_01',29965007,'2026-12-22 00:47:01'),
(29,'admin_root','history_test_1797900497',29965008,'2026-12-22 00:48:18'),
(30,'admin_root','hs_nguyen_an_12a1',29965009,'2026-12-22 00:49:00'),
(31,'admin_root','gv_thinh_giang_01',29965009,'2026-12-22 00:49:01'),
(32,'admin_root','ph_nguyen_van_hai',29965009,'2026-12-22 00:49:01'),
(33,'admin_root','gv_kiem_pho_ht_01',29965009,'2026-12-22 00:49:01'),
(34,'admin_root','gv_kiem_pho_ht_01',29965010,'2026-12-22 00:50:00'),
(35,'admin_root','hs_nguyen_an_12a1',29965010,'2026-12-22 00:50:00'),
(36,'admin_root','fl_1797900663691735_t',29965011,'2026-12-22 00:51:05'),
(37,'admin_root','fl_1797900663691735_b',29965011,'2026-12-22 00:51:05'),
(38,'admin_root','fl_1797900663691735_s',29965011,'2026-12-22 00:51:05'),
(39,'admin_root','fl_1797900663691735_p',29965011,'2026-12-22 00:51:06'),
(40,'admin_root','gv_kiem_pho_ht_01',29965011,'2026-12-22 00:51:08'),
(41,'admin_root','hieu_truong_01',29965014,'2026-12-22 00:54:04'),
(42,'admin_root','case_test_1797902064',29965034,'2026-12-22 01:14:25'),
(43,'admin_root','gv_kiem_pho_ht_01',29965034,'2026-12-22 01:14:27'),
(44,'admin_root','hs_nguyen_an_12a1',29965034,'2026-12-22 01:14:27'),
(45,'admin_root','ph_nguyen_van_hai',29965034,'2026-12-22 01:14:28'),
(46,'admin_root','hieu_truong_01',29965034,'2026-12-22 01:14:28'),
(47,'admin_root','case_test_1797902542',29965042,'2026-12-22 01:22:23'),
(48,'admin_root','gv_kiem_pho_ht_01',29965042,'2026-12-22 01:22:26'),
(49,'admin_root','hs_nguyen_an_12a1',29965042,'2026-12-22 01:22:26'),
(50,'admin_root','ph_nguyen_van_hai',29965042,'2026-12-22 01:22:26'),
(51,'admin_root','hieu_truong_01',29965042,'2026-12-22 01:22:27'),
(52,'admin_root','hieu_truong_01',29965044,'2026-12-22 01:24:27'),
(53,'admin_root','gv_kiem_pho_ht_01',29965045,'2026-12-22 01:25:29'),
(54,'admin_root','fl_1797902882076161_t',29965048,'2026-12-22 01:28:03'),
(55,'admin_root','fl_1797902882076161_b',29965048,'2026-12-22 01:28:03'),
(56,'admin_root','fl_1797902882076161_s',29965048,'2026-12-22 01:28:04'),
(57,'admin_root','fl_1797902882076161_p',29965048,'2026-12-22 01:28:04'),
(58,'admin_root','hs_nguyen_an_12a1',29965049,'2026-12-22 01:29:00'),
(59,'admin_root','gv_thinh_giang_01',29965049,'2026-12-22 01:29:01'),
(60,'admin_root','ph_nguyen_van_hai',29965049,'2026-12-22 01:29:01'),
(61,'admin_root','gv_kiem_pho_ht_01',29965049,'2026-12-22 01:29:01'),
(62,'admin_root','gv_kiem_pho_ht_01',29965050,'2026-12-22 01:30:00'),
(63,'admin_root','hs_nguyen_an_12a1',29965050,'2026-12-22 01:30:00'),
(64,'admin_root','sign_teacher_8d9d0b6a76f1',29965749,'2026-12-22 13:09:00'),
(65,'admin_root','sign_board_8d9d0b6a76f1',29965749,'2026-12-22 13:09:00'),
(66,'admin_root','sign_student_8d9d0b6a76f1',29965749,'2026-12-22 13:09:01'),
(67,'admin_root','sign_teacher_8d9d0b6a76f1',29965749,'2026-12-22 13:09:02'),
(68,'admin_root','sign_teacher_8d9d0b6a76f1',29965750,'2026-12-22 13:10:00'),
(69,'admin_root','sign_teacher_8d9d0b6a76f1',29965750,'2026-12-22 13:10:01'),
(70,'admin_root','sign_teacher_8d9d0b6a76f1',29965751,'2026-12-22 13:11:00'),
(71,'admin_root','sign_board_8d9d0b6a76f1',29965751,'2026-12-22 13:11:01'),
(72,'admin_root','sign_teacher_8d9d0b6a76f1',29965751,'2026-12-22 13:11:02'),
(73,'admin_root','sign_teacher_8d9d0b6a76f1',29965752,'2026-12-22 13:12:00'),
(74,'admin_root','sign_board_8d9d0b6a76f1',29965752,'2026-12-22 13:12:01'),
(75,'admin_root','sign_teacher_e0cb2d8f1853',29965769,'2026-12-22 13:29:00'),
(76,'admin_root','sign_board_e0cb2d8f1853',29965769,'2026-12-22 13:29:00'),
(77,'admin_root','sign_student_e0cb2d8f1853',29965769,'2026-12-22 13:29:01'),
(78,'admin_root','sign_teacher_e0cb2d8f1853',29965769,'2026-12-22 13:29:02'),
(79,'admin_root','sign_teacher_e0cb2d8f1853',29965770,'2026-12-22 13:30:00'),
(80,'admin_root','sign_teacher_e0cb2d8f1853',29965770,'2026-12-22 13:30:00'),
(81,'admin_root','sign_teacher_e0cb2d8f1853',29965771,'2026-12-22 13:31:00'),
(82,'admin_root','sign_board_e0cb2d8f1853',29965771,'2026-12-22 13:31:01'),
(83,'admin_root','sign_teacher_e0cb2d8f1853',29965771,'2026-12-22 13:31:02'),
(84,'admin_root','sign_teacher_e0cb2d8f1853',29965772,'2026-12-22 13:32:00'),
(85,'admin_root','sign_board_e0cb2d8f1853',29965772,'2026-12-22 13:32:01'),
(86,'admin_root','sign_teacher_4755fd0c142b',29965775,'2026-12-22 13:35:00'),
(87,'admin_root','sign_board_4755fd0c142b',29965775,'2026-12-22 13:35:00'),
(88,'admin_root','sign_student_4755fd0c142b',29965775,'2026-12-22 13:35:01'),
(89,'admin_root','sign_teacher_4755fd0c142b',29965775,'2026-12-22 13:35:01'),
(90,'admin_root','sign_teacher_4755fd0c142b',29965776,'2026-12-22 13:36:00'),
(91,'admin_root','sign_teacher_4755fd0c142b',29965776,'2026-12-22 13:36:00'),
(92,'admin_root','sign_teacher_4755fd0c142b',29965777,'2026-12-22 13:37:00'),
(93,'admin_root','sign_board_4755fd0c142b',29965777,'2026-12-22 13:37:01'),
(94,'admin_root','sign_teacher_4755fd0c142b',29965777,'2026-12-22 13:37:02'),
(95,'admin_root','sign_teacher_4755fd0c142b',29965778,'2026-12-22 13:38:00'),
(96,'admin_root','sign_board_4755fd0c142b',29965778,'2026-12-22 13:38:01'),
(97,'admin_root','native_device_1797949055948',29965817,'2026-12-22 14:17:37'),
(98,'admin_root','native_device_1797949055948',29965818,'2026-12-22 14:18:02'),
(99,'admin_root','native_device_1797949854670',29965830,'2026-12-22 14:30:56'),
(100,'admin_root','native_device_1797949854670',29965831,'2026-12-22 14:31:02'),
(101,'admin_root','native_device_1797949854670',29965832,'2026-12-22 14:32:01'),
(102,'admin_root','fd_b0fbb250d203_teacher',29965846,'2026-12-22 14:46:58'),
(103,'admin_root','fd_b0fbb250d203_teacher',29965847,'2026-12-22 14:47:00'),
(104,'admin_root','fd_b0fbb250d203_student',29965847,'2026-12-22 14:47:01'),
(105,'admin_root','fd_b0fbb250d203_parent',29965847,'2026-12-22 14:47:02'),
(106,'admin_root','hs_nguyen_an_12a1',29965867,'2026-12-22 15:07:52'),
(107,'admin_root','hs_nguyen_an_12a1',29965868,'2026-12-22 15:08:40'),
(108,'admin_root','hs_nguyen_an_12a1',29965904,'2026-12-22 15:44:15');
/*!40000 ALTER TABLE `totp_issues` ENABLE KEYS */;

--
-- Dumping events for database 'authshield_staging'
--

--
-- Dumping routines for database 'authshield_staging'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-22 23:15:15
