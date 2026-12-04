import app from "./app";
import config from "./config/env";
import { initDB } from "./config/db";

const main = () => {
    app.listen(config.port, () => {
        initDB();
        console.log(`App listening on port ${config.port}`);
    });
};

main();
