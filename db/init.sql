-- Mintral Database Initialization
-- This file is auto-executed by Docker Compose on first MySQL startup

CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `unionId` varchar(255) NOT NULL,
  `name` varchar(255),
  `email` varchar(320),
  `avatar` text,
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `lastSignInAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `unionId` (`unionId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `projects` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `name` varchar(255) NOT NULL,
  `client` varchar(255),
  `description` text,
  `type` enum('superficie','subterranea','industrial','obra_civil') NOT NULL DEFAULT 'superficie',
  `status` enum('borrador','en_revision','enviado','ganado','perdido','archivado') NOT NULL DEFAULT 'borrador',
  `region` varchar(100),
  `comuna` varchar(100),
  `altitud` varchar(20),
  `distancia_santiago` varchar(50),
  `turno` enum('7x7','5x2','4x3','14x14') DEFAULT '7x7',
  `monto_total` decimal(18,2),
  `fecha_limite` timestamp NULL,
  `fecha_inicio` timestamp NULL,
  `fecha_termino` timestamp NULL,
  `created_by` varchar(255),
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wbs_nodes` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `project_id` bigint UNSIGNED NOT NULL,
  `code` varchar(50) NOT NULL,
  `name` varchar(255) NOT NULL,
  `type` enum('capitulo','subcapitulo','partida') NOT NULL DEFAULT 'partida',
  `parent_id` bigint UNSIGNED,
  `order` bigint DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `budget_items` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `wbs_node_id` bigint UNSIGNED NOT NULL,
  `project_id` bigint UNSIGNED NOT NULL,
  `description` varchar(500),
  `unit` varchar(50),
  `quantity` varchar(50),
  `rendimiento` varchar(50),
  `unit_price` decimal(18,2),
  `total_price` decimal(18,2),
  `formula` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `apu_resources` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `budget_item_id` bigint UNSIGNED NOT NULL,
  `type` enum('mano_obra','material','equipo','subcontrato') NOT NULL,
  `description` varchar(255) NOT NULL,
  `unit` varchar(50),
  `quantity` varchar(50),
  `unit_price` decimal(18,2),
  `total_price` decimal(18,2),
  `rendimiento` varchar(50),
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `price_alerts` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `project_id` bigint UNSIGNED,
  `resource_name` varchar(255) NOT NULL,
  `severity` enum('alta','media','baja') NOT NULL DEFAULT 'media',
  `current_price` decimal(18,2),
  `previous_price` decimal(18,2),
  `variation` decimal(10,2),
  `message` text,
  `resolved` bigint DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `activities` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `project_id` bigint UNSIGNED,
  `user_name` varchar(255),
  `action` varchar(100) NOT NULL,
  `description` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cronograma_items` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `project_id` bigint UNSIGNED,
  `tipo_documento` enum('calidad','hse','medio_ambiente','revision_presupuesto','aprobacion_presupuesto') NOT NULL,
  `nombre` varchar(255) NOT NULL,
  `descripcion` text,
  `responsable` varchar(100),
  `responsable_email` varchar(100),
  `etapa` enum('elaboracion','revision','aprobacion','completado','atrasado') NOT NULL DEFAULT 'elaboracion',
  `fecha_inicio` timestamp NULL,
  `fecha_limite` timestamp NULL,
  `fecha_completado` timestamp NULL,
  `dias_alertar` bigint DEFAULT 3,
  `dependencia_id` bigint UNSIGNED,
  `prioridad` enum('baja','media','alta','critica') NOT NULL DEFAULT 'media',
  `estado` enum('pendiente','en_progreso','en_revision','aprobado','rechazado','completado','atrasado') NOT NULL DEFAULT 'pendiente',
  `progreso_porcentaje` bigint DEFAULT 0,
  `notas` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cronograma_actividad_log` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `item_id` bigint UNSIGNED NOT NULL,
  `usuario` varchar(100),
  `accion` enum('creo','edito','avanzo_etapa','comento','aprobo','rechazo') NOT NULL,
  `descripcion` text,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cronograma_alertas` (
  `id` bigint AUTO_INCREMENT NOT NULL,
  `item_id` bigint UNSIGNED NOT NULL,
  `tipo` enum('proximo_vencimiento','vencido','dependencia_bloqueada','cambio_estado') NOT NULL,
  `mensaje` varchar(500),
  `leida` bigint DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
