import express from "express";                       //основной веб-сервер
import multer from "multer";                         //middleware для обработки файловых upload (multipart/form-data)
import cors, { type CorsOptions } from "cors";       //позволяет фронту обращаться к серверу с другого порта.
import axios from "axios";                           //для отправки запросов на ImageKit API.
import dotenv from "dotenv";                         //подтягивает .env переменные
import path from "path";                             //для работы с локальными файлами перед загрузкой на ImageKit.
import fs from "fs";                                 //для работы с локальными файлами перед загрузкой на ImageKit.

dotenv.config();

const app = express();                      //Создаём сервер express()

const corsOptions: CorsOptions = { origin: "*" };   //Настраиваем CORS так, чтобы любой фронт мог слать запросы на сервер (origin: "*")
app.use(cors(corsOptions));

const upload = multer({ dest: "uploads/" });  //Настройка multer: все загружаемые файлы временно сохраняются в папку uploads/

//Роут /upload слушает POST-запросы. upload.single("file") — multer вытаскивает файл из поля формы с именем file
app.post("/upload", upload.single("file"), async (req, res) => {
    if (!req.file) return res.status(400).send("No file uploaded"); //Если файла нет, сразу возвращаем 400 Bad Request.

    const filePath = path.resolve(req.file.path);        //полный путь к временному файлу на сервере.
    const fileName = req.file.originalname;              //оригинальное имя файла.
    const fileData = fs.readFileSync(filePath); // читаем файл в память, чтобы отправить на ImageKit.

    try {
        const resp = await axios.post(   //Отправляем POST-запрос на ImageKit API.
            "https://upload.imagekit.io/api/v1/files/upload",
            {
                file: fileData.toString("base64"),    //Файл кодируется в Base64.
                fileName,
            },
            {
                headers: {
                    Authorization:  //Авторизация через Basic Auth с приватным ключом (это безопасно, так как ключ только на сервере).
                        "Basic " +
                        Buffer.from(process.env.IMAGEKIT_PRIVATE_KEY + ":").toString("base64"),
                },
            }
        );

        fs.unlinkSync(filePath);   //После отправки удаляем временный файл (unlinkSync).

        const imageUrl = `${process.env.URL_ENDPOINT}/${resp.data.filePath}`; //Формируем ссылку на картинку (imageUrl) через URL_ENDPOINT из .env.
        res.json({ url: imageUrl });     //Отправляем JSON на фронт: { url: "..." }
    } catch (error: unknown) {           //Обрабатываем ошибки.
        fs.unlinkSync(filePath);         //Всегда удаляем временный файл, даже если что-то пошло не так.

        if (axios.isAxiosError(error) && error.response) {  //Различаем ошибки Axios, обычные ошибки JS и неизвестные.
            res.status(500).json({ error: error.response.data });
        } else if (error instanceof Error) {
            res.status(500).json({ error: error.message });
        } else {
            res.status(500).json({ error: "Unknown server error" });
        }
    }
});

app.listen(3001, () => {     //Запускаем сервер на порту 3001.
    console.log("Server started on http://localhost:3001");   //Теперь фронт может обращаться к http://localhost:3001/upload.
});
