-- CreateTable
CREATE TABLE "WafEvent" (
    "id" TEXT NOT NULL,
    "ts" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "request_id" TEXT NOT NULL,
    "src_ip" TEXT,
    "method" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "query_json" TEXT,
    "headers_json" TEXT,
    "body_text" TEXT,
    "matched_rules" TEXT,
    "action" TEXT NOT NULL,
    "status_code" INTEGER,
    "latency_ms" INTEGER,
    "notes" TEXT,

    CONSTRAINT "WafEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WafRule" (
    "id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "fields" TEXT,
    "pattern" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "priority" INTEGER NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WafRule_pkey" PRIMARY KEY ("id")
);
