ALTER TABLE "director_profiles" DROP CONSTRAINT IF EXISTS "ck_dp_validation";

ALTER TABLE "director_profiles"
    ADD CONSTRAINT "ck_dp_validation"
    CHECK (
        (
            "validation_status" IN ('DRAFT', 'PENDING')
            AND "validated_by" IS NULL
            AND "validated_at" IS NULL
        )
        OR (
            "validation_status" IN ('APPROVED', 'REJECTED')
            AND "validated_by" IS NOT NULL
            AND "validated_at" IS NOT NULL
        )
    );
