CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE "project_embeddings" (
    "project_id" UUID NOT NULL,
    "content_hash" VARCHAR(64) NOT NULL,
    "model_id" VARCHAR(120) NOT NULL,
    "embedding" vector(768) NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "project_embeddings_pkey" PRIMARY KEY ("project_id"),
    CONSTRAINT "project_embeddings_project_id_fkey"
        FOREIGN KEY ("project_id") REFERENCES "projects"("id")
        ON DELETE CASCADE ON UPDATE NO ACTION
);

CREATE INDEX "ix_project_embeddings_embedding_hnsw"
    ON "project_embeddings"
    USING hnsw ("embedding" vector_cosine_ops);
