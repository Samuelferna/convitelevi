const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzPR92a1OJSaH0aYT_zMrlh9JO3LaPZq0wfGmif6NVZnuBbIG--tpE2rS51VeXDf5hvdg/exec';
const ADMIN_USERS = {
    'CAMILA': 'Levi1ano',
    'SAMUEL': 'Levi' // Mantive a senha original caso você também queira entrar
};

document.addEventListener('DOMContentLoaded', () => {
    // Login Logic
    const loginForm = document.getElementById('login-form');
    const loginSection = document.getElementById('login-section');
    const adminSection = document.getElementById('admin-section');
    const loginError = document.getElementById('login-error');

    // Check existing session
    if (localStorage.getItem('convite_admin_logged_in') === 'true') {
        loginSection.classList.add('hidden');
        adminSection.classList.remove('hidden');
        loadAdminData();
    }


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

            // Recarrega a tabela de presentes e confirmações
            loadAdminData();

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

    // Load Admin Data
    let globalRsvpData = [];

    async function loadAdminData() {
        const presentesTbody = document.querySelector('#presentes-table tbody');
        const rsvpTbody = document.querySelector('#rsvp-table tbody');

        try {
            const response = await fetch(SCRIPT_URL);
            const json = await response.json();

            if (json.success) {
                // Render Presentes
                if (json.presentes && json.presentes.length > 0) {
                    presentesTbody.innerHTML = '';
                    json.presentes.forEach(p => {
                        const deleteBtnHTML = p.status !== 'Reservado'
                            ? `<button class="btn" style="background:#e53935; color:white; padding: 4px 8px; border-radius: 4px; font-size: 0.85em; cursor:pointer;" onclick="deleteGift('${p.id}')">Excluir</button>`
                            : `<span style="font-size: 0.85em; color: #999;">-</span>`;

                        presentesTbody.innerHTML += `
                            <tr>
                                <td>${p.nome}</td>
                                <td><span style="padding: 4px 8px; border-radius: 4px; background: ${p.status === 'Reservado' ? '#ffebee' : '#e8f5e9'}; color: ${p.status === 'Reservado' ? '#c62828' : '#2e7d32'}; font-size: 0.85em; font-weight: bold;">${p.status}</span></td>
                                <td>${p.reservadoPor || '-'}</td>
                                <td style="text-align: center;">${deleteBtnHTML}</td>
                            </tr>
                        `;
                    });
                } else {
                    presentesTbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">Nenhum presente cadastrado.</td></tr>';
                }

                // Render RSVPs
                if (json.rsvps && json.rsvps.length > 0) {
                    globalRsvpData = json.rsvps;
                    rsvpTbody.innerHTML = '';
                    json.rsvps.forEach(r => {
                        const dateObj = new Date(r.timestamp);
                        const dataStr = dateObj.toLocaleDateString('pt-BR') + ' ' + dateObj.toLocaleTimeString('pt-BR');
                        const outros = [r.nomesAdultos, r.nomesCriancas].filter(Boolean).join(', ');

                        rsvpTbody.innerHTML += `
                            <tr>
                                <td style="font-size: 0.85em;">${dataStr}</td>
                                <td><strong>${r.nome}</strong></td>
                                <td>${r.whatsapp}</td>
                                <td style="text-align:center;">${r.adultos}</td>
                                <td style="text-align:center;">${r.criancas}</td>
                                <td style="font-size: 0.85em;">${outros || '-'}</td>
                            </tr>
                        `;
                    });
                } else {
                    rsvpTbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">Nenhuma confirmação ainda.</td></tr>';
                }
            } else {
                presentesTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red;">Erro ao carregar.</td></tr>';
                rsvpTbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Erro ao carregar.</td></tr>';
            }
        } catch (err) {
            console.error(err);
            presentesTbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:red;">Erro de conexão.</td></tr>';
            rsvpTbody.innerHTML = '<tr><td colspan="6" style="text-align:center; color:red;">Erro de conexão.</td></tr>';
        }
    }

    // Delete Gift Logic
    window.deleteGift = async function (id) {
        if (!confirm('Tem certeza que deseja excluir este presente?')) return;

        try {
            const response = await fetch(SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    action: 'delete_gift',
                    data: { id: id }
                })
            });

            showMessage('success', 'Presente excluído com sucesso!');
            loadAdminData(); // Atualiza a tabela
        } catch (err) {
            console.error(err);
            showMessage('error', 'Erro ao excluir presente.');
        }
    };

    // Call loadAdminData when successfully logged in
    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value.trim().toUpperCase();
        const pwd = document.getElementById('password').value;

        if (ADMIN_USERS[username] && ADMIN_USERS[username] === pwd) {
            localStorage.setItem('convite_admin_logged_in', 'true');
            localStorage.setItem('convite_admin_user', username);
            loginSection.classList.add('hidden');
            adminSection.classList.remove('hidden');
            loadAdminData();
        } else {
            loginError.classList.remove('hidden');
        }
    });

    // Excel Export Logic
    const exportBtn = document.getElementById('export-excel-btn');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            if (globalRsvpData.length === 0) {
                alert('Nenhum dado para exportar.');
                return;
            }

            // Format data for Excel
            const excelData = globalRsvpData.map(row => {
                const dateObj = new Date(row.timestamp);
                const dataStr = dateObj.toLocaleDateString('pt-BR') + ' ' + dateObj.toLocaleTimeString('pt-BR');
                return {
                    'Data/Hora': dataStr,
                    'Nome': row.nome,
                    'WhatsApp': row.whatsapp,
                    'Adultos': row.adultos,
                    'Crianças': row.criancas,
                    'Outros Nomes': [row.nomesAdultos, row.nomesCriancas].filter(Boolean).join(' e ')
                };
            });

            // Create worksheet and workbook
            const worksheet = XLSX.utils.json_to_sheet(excelData);
            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, "Confirmações");

            // Export to XLSX file
            XLSX.writeFile(workbook, "Confirmacoes_Levi.xlsx");
        });
    }

    // Logout Logic
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('convite_admin_logged_in');
            localStorage.removeItem('convite_admin_user');
            loginSection.classList.remove('hidden');
            adminSection.classList.add('hidden');
            loginForm.reset();
        });
    }

});
