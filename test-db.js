const db = require("./database");

async function testDatabase() {
    try {
        const [rows] = await db.query("SELECT 1 AS test");

        console.log("MySQL connected successfully.");
        console.log(rows);

        await db.execute(
            "INSERT INTO activity (event) VALUES (?)",
            ["database_test"]
        );

        console.log("Test data saved successfully.");

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        await db.end();
    }
}

testDatabase();