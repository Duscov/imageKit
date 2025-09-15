import React, { useState } from "react";
import axios from "axios";

const App: React.FC = () => {
    const [file, setFile] = useState<File | null>(null); //file хранит выбранный пользователем файл.
    const [imgUrl, setImgUrl] = useState<string>("");    //imgUrl — ссылка на загруженную картинку, чтобы показать её в интерфейсе.

    //Обработчик выбора файла в <input type="file" />
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) setFile(e.target.files[0]); //Берём только первый файл (files[0])
    };

    const handleUpload = async () => {
        if (!file) return;
        const formData = new FormData();   //Создаём FormData, чтобы отправить файл через multipart/form-data.
        formData.append("file", file);

        try {
            const resp = await axios.post("/upload", formData, { //Отправляем запрос на сервер через прокси /upload
                headers: { "Content-Type": "multipart/form-data" },
            });
            setImgUrl(resp.data.url);  //Получаем url картинки и сохраняем в состояние, чтобы показать пользователю.
        } catch {
            alert("Ошибка загрузки!");
        }
    };

    return (
        <div>
            <input type="file" onChange={handleFileChange} />
            <button onClick={handleUpload}>Загрузить фото</button>
            {imgUrl && (     //Если imgUrl существует → показываем картинку на странице.
                <div>
                    <h3>Фото загружено:</h3>
                    <img src={imgUrl} alt="uploaded" style={{ maxWidth: 400 }} />
                </div>
            )}
        </div>
    );
};

export default App;
