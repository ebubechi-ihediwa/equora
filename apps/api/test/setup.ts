// Runs in every test worker before modules load. Integration tests use the isolated `equora_test` database.
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? 'postgresql://equora:equora_dev_pw@127.0.0.1:54329/equora_test';
process.env.AUTH_SECRET = 'test-secret-test-secret-test-secret-0123456789';
process.env.RATE_LIMIT_ENABLED = process.env.RATE_LIMIT_ENABLED ?? 'false';
process.env.LOG_LEVEL = process.env.LOG_LEVEL ?? 'silent';
process.env.SWAGGER_ENABLED = 'false';
// Trade-mechanics tests use deliberately extreme prices; the price band has its own unit tests.
process.env.PRICE_BANDS = 'false';
