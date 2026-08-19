const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxqbvGoaVoLYUa7igYSthIdV_T3fFQ8g3QlUYCg_PJupv86cQ6OgSCO81PbAe9AKkw/exec';
const PASSWORD = 'Levi'; // Definido pelo usuário

document.addEventListener('DOMContentLoaded', () => {
    // Login Logic
    const loginForm = document.getElementById('login-form');
    const loginSection = document.getElementById('login-section');
    const adminSection = document.getElementById('admin-section');
    const loginError = document.getElementById('login-error');

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const pwd = document.getElementById('password').value;

        if (pwd === PASSWORD) {
            loginSection.classList.add('hidden');
            adminSection.classList.remove('hidden');
        } else {
            loginError.classList.remove('hidden');
        }
    });

    // Image Preview Logic
    const fileInput = document.getElementById('gift-image');
    const imagePreview = document.getElementById('image-preview');
    let base64String = '';

    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();

            reader.onload = function (readerEvent) {
                base64String = readerEvent.target.result;
                imagePreview.src = base64String;
                imagePreview.style.display = 'block';
            }

            reader.readAsDataURL(file);
        } else {
            imagePreview.style.display = 'none';
            base64String = '';
        }
    });

    // Add Gift Logic
    const addGiftForm = document.getElementById('add-gift-form');
    const adminMessage = document.getElementById('admin-message');
    const submitBtn = document.getElementById('submit-btn');

    addGiftForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!base64String) {
            showMessage('error', 'Por favor, selecione uma imagem.');
            return;
        }

        const originalText = submitBtn.innerText;
        submitBtn.innerText = 'Enviando para o Google Drive...';
        submitBtn.disabled = true;

        const file = fileInput.files[0];

        const data = {
            nome: document.getElementById('gift-name').value,
            link: document.getElementById('gift-link').value,
            imageBase64: base64String,
            mimeType: file.type,
            imageName: file.name
        };

        try {
            // Usamos mode: 'no-cors' para contornar problemas de redirecionamento 302 do google
            const response = await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'add_gift',
                    data: data
                })
            });

            showMessage('success', 'Presente enviado e processado com sucesso!');
            addGiftForm.reset();
            imagePreview.style.display = 'none';
            base64String = '';

        } catch (err) {
            showMessage('error', 'Erro ao enviar presente. Verifique a URL do Web App e as permissões.');
            console.error(err);
        } finally {
            submitBtn.innerText = originalText;
            submitBtn.disabled = false;
        }
    });

    function showMessage(type, text) {
        adminMessage.className = `message ${type}`;
        adminMessage.innerText = text;
        adminMessage.classList.remove('hidden');

        setTimeout(() => {
            adminMessage.classList.add('hidden');
        }, 5000);
    }
});
