async function saveActivity(event) {

    try {

        const response = await fetch("/api/activity", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                event: event
            })

        });

        if (!response.ok) {
            throw new Error("Database request failed.");
        }

        console.log("Activity saved successfully.");

    } catch (error) {

        console.error(error.message);

    }

}