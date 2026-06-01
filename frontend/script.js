document.addEventListener('DOMContentLoaded', () => {
    // Existing elements (unchanged from your code)
    const signupForm = document.getElementById('signup-form');
    const loginForm = document.getElementById('login-form');
    const forgotPasswordLink = document.getElementById('forgot-password-link');
    const userNameElement = document.getElementById('user-name');
    const profileNameElement = document.querySelector('.profile-name');
    const profileIconElement = document.querySelector('.profile-icon');
    const greetingText = document.getElementById('greeting-text');
    const addBtn = document.getElementById('add-equipment-btn');
    const detailsSection = document.getElementById('equipment-details-section');
    const addSection = document.getElementById('add-equipment-section');
    const addEquipmentForm = document.getElementById('add-equipment-form');

    // New elements for forgot password
    const resetPasswordForm = document.getElementById('reset-password-form');
    
    // New elements for user profile dropdown
    const userProfileDropdown = document.getElementById('user-profile-dropdown');
    const dropdownMenu = document.querySelector('.dropdown-menu');
    const logoutBtn = document.getElementById('logout-btn');

    // New elements for change password page
    const changePasswordForm = document.getElementById('change-password-form');
    
    // New elements for About Us
    const aboutUsLink = document.getElementById('about-us-link');
    const dashboardLink = document.getElementById('dashboard-link');
    const dashboardMainContent = document.getElementById('dashboard-main-content');
    const aboutUsContent = document.getElementById('about-us-content');
    const aboutUsNavItem = document.getElementById('about-us-nav-item');
    const dashboardNavItem = document.getElementById('dashboard-nav-item');
    
    // New element for delete button
    const deleteBtn = document.getElementById('delete-row-btn');

    // FIX: Populate metrics with sample data points for initial chart visibility
    const equipmentMetrics = {
        'Defibrillator': { used: 15, breakdown: 4, color: '#ef6a87ff' },
        'Patient Monitor': { used: 25, breakdown: 2, color: '#46e422ff' },
        'Infusion Pump': { used: 18, breakdown: 6, color: '#fffb0aff' },
        'X-ray Machine': { used: 10, breakdown: 1, color: '#34ededff' },
        'Nebulizer': { used: 8, breakdown: 3, color: '#9966FF' }
    };

    // Chart instances
    let topUsedChart, highestBreakdownChart;

    // Function to check password strength
    function isStrongPassword(password) {
        const strongRegex = new RegExp("^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[!@#\\$%\\^&\\*])(?=.{8,})");
        return strongRegex.test(password);
    }

    // Hash password (a simple, non-secure method for demonstration)
    async function hashPassword(password) {
        const encoder = new TextEncoder();
        const data = encoder.encode(password);
        const hashBuffer = await crypto.subtle.digest('SHA-256', data);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    }

    // Handle Signup form submission
    if (signupForm) {
        signupForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const nameInput = document.getElementById('signup-name');
            const emailInput = document.getElementById('signup-email');
            const passwordInput = document.getElementById('signup-password');
            const fullName = nameInput.value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();

            if (!isStrongPassword(password)) {
                alert('Password must be at least 8 characters, and include an uppercase letter, a lowercase letter, a number, and a special character.');
                return;
            }

            const hashedPassword = await hashPassword(password);
            
            localStorage.setItem('userName', fullName);
            localStorage.setItem('userEmail', email);
            localStorage.setItem('userPassword', hashedPassword);
            
            alert('Sign up successful! Redirecting to your dashboard...');
            window.location.href = '/'; // FIX: Redirect to root dashboard URL
        });
    }

    // Handle Login form submission
    if (loginForm) {
        loginForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const emailInput = document.getElementById('login-email');
            const passwordInput = document.getElementById('login-password');
            
            // Extract username from email (part before @) and capitalize first letter
            const username = emailInput.value.split('@')[0];
            const formattedUsername = username.charAt(0).toUpperCase() + username.slice(1);
            
            // Store username in localStorage
            localStorage.setItem('username', formattedUsername);
            
            // Redirect to dashboard
            window.location.href = 'dashboard.html';
            const email = emailInput.value.trim();
            const password = passwordInput.value.trim();
            
            // For demo purposes, redirect to dashboard on any login attempt
            // In a real application, you would validate credentials here
            window.location.href = 'dashboard.html';
            return;

            const storedEmail = localStorage.getItem('userEmail');
            const storedPasswordHash = localStorage.getItem('userPassword');

            if (!storedEmail) {
                alert('No user found. Please sign up first.');
                return;
            }
            
            const hashedPassword = await hashPassword(password);

            if (email === storedEmail && hashedPassword === storedPasswordHash) {
                alert('Login successful! Redirecting to dashboard...');
                window.location.href = '/'; // FIX: Redirect to root dashboard URL
            } else {
                alert('Invalid email or password.');
            }
        });
    }

    // Handle Forgot Password link click
    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = '/static_assets/forgot_password.html'; // FIX: Use static_assets path
        });
    }

    // Handle Reset Password form submission (direct reset, no OTP)
    if (resetPasswordForm) {
        resetPasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('email').value.trim();
            const newPassword = document.getElementById('new-password').value.trim();
            const confirmNewPassword = document.getElementById('confirm-new-password').value.trim();
            const storedEmail = localStorage.getItem('userEmail');

            if (email !== storedEmail) {
                alert('Email not found. Please check your email address.');
                return;
            }
            if (newPassword !== confirmNewPassword) {
                alert('New passwords do not match.');
                return;
            }
            if (!isStrongPassword(newPassword)) {
                alert('New password is not strong enough. It must be at least 8 characters, and include an uppercase letter, a lowercase letter, a number, and a special character.');
                return;
            }

            const hashedPassword = await hashPassword(newPassword);
            localStorage.setItem('userPassword', hashedPassword);
            
            alert('Password has been successfully reset! You can now log in with your new password.');
            window.location.href = '/static_assets/login.html'; // FIX: Use static_assets path
        });
    }

    // Handle Change Password form submission
    if (changePasswordForm) {
        changePasswordForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const currentPassword = document.getElementById('current-password').value.trim();
            const newPassword = document.getElementById('new-password').value.trim();
            const confirmNewPassword = document.getElementById('confirm-new-password').value.trim();

            const storedPasswordHash = localStorage.getItem('userPassword');
            const hashedCurrentPassword = await hashPassword(currentPassword);

            if (hashedCurrentPassword !== storedPasswordHash) {
                alert('Incorrect current password.');
                return;
            }
            if (newPassword !== confirmNewPassword) {
                alert('New passwords do not match.');
                return;
            }
            if (!isStrongPassword(newPassword)) {
                alert('New password is not strong enough.');
                return;
            }

            const hashedNewPassword = await hashPassword(newPassword);
            localStorage.setItem('userPassword', hashedNewPassword);
            alert('Password changed successfully! Please log in again with your new password.');
            window.location.href = '/static_assets/login.html'; // FIX: Use static_assets path
        });
    }
    
    // ... (Chart and Dashboard logic continues below, including the successful fixes for charts and toggle) ...

    // Dashboard functionality (including chart logic)
    if (greetingText) {
        const userName = localStorage.getItem('userName') || 'User';
        const hour = new Date().getHours();
        let greetingMessage;
        if (hour < 12) {
            greetingMessage = 'Good Morning';
        } else if (hour < 18) {
            greetingMessage = 'Good Afternoon';
        } else {
            greetingMessage = 'Good Evening';
        }
        greetingText.textContent = greetingMessage;
        
        if (userNameElement) {
            // Get user's initials
            const getInitials = (name) => {
                return name.split(' ')
                    .map(word => word[0])
                    .join('')
                    .toUpperCase();
            };
            
            const userInitials = getInitials(userName);
            
            // Update the username display with initials
            const profileInitials = document.querySelector('.profile-initials');
            if (profileInitials) {
                profileInitials.textContent = userInitials;
            }
            
            // Keep the full name in the greeting
            userNameElement.textContent = `Hello ${userName}!`;
        }

        function getChartData(metric) {
            const labels = Object.keys(equipmentMetrics);
            const data = labels.map(label => equipmentMetrics[label][metric]);
            const backgroundColors = labels.map(label => equipmentMetrics[label].color);

            return { labels, datasets: [{ data, backgroundColor: backgroundColors, hoverOffset: 4 }] };
        }

        function initializeCharts() {
            const topUsedCtx = document.getElementById('pieChart1')?.getContext('2d');
            const highestBreakdownCtx = document.getElementById('pieChart2')?.getContext('2d');

            if (topUsedCtx) {
                topUsedChart = new Chart(topUsedCtx, {
                    type: 'pie',
                    data: getChartData('used'), 
                    options: {
                        responsive: true,
                        plugins: {
                            legend: { position: 'right' },
                            title: { display: true, text: 'Top Most Used Machines' }
                        }
                    }
                });
            }

            if (highestBreakdownCtx) {
                highestBreakdownChart = new Chart(highestBreakdownCtx, {
                    type: 'pie',
                    data: getChartData('breakdown'), 
                    options: {
                        responsive: true,
                        plugins: {
                            legend: { position: 'right' },
                            title: { display: true, text: 'Machines with Highest Breakdown Time' }
                        }
                    }
                });
            }
        }
        
        function updateCharts() {
            if (topUsedChart) {
                topUsedChart.data = getChartData('used');
                topUsedChart.update();
            }
            if (highestBreakdownChart) {
                highestBreakdownChart.data = getChartData('breakdown');
                highestBreakdownChart.update();
            }
        }
        
        initializeCharts();

        // Set user's initial from their name
    const profileInitials = document.querySelector('.profile-icon');
    const profileName = document.querySelector('.profile-name');
    if (profileInitials && profileName) {
        const nameParts = profileName.textContent.trim().split(' ');
        const initials = nameParts.map(part => part[0]).join('').toUpperCase();
        profileInitials.textContent = initials || 'U';
    }

    // User profile dropdown functionality
    if (userProfileDropdown && dropdownMenu) {
        // Toggle dropdown menu
        userProfileDropdown.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdownMenu.classList.toggle('show');
        });

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!userProfileDropdown.contains(e.target)) {
                dropdownMenu.classList.remove('show');
            }
        });

        // Logout functionality
        if (logoutBtn) {
            logoutBtn.addEventListener('click', (e) => {
                e.preventDefault();
                // Clear any user session data
                localStorage.removeItem('userName');
                localStorage.removeItem('userEmail');
                // Redirect to login page
                window.location.href = 'login.html';
            });
        }
    }

        const equipmentNamesList = document.getElementById('equipment-names');
        if (equipmentNamesList) {
            const equipmentNames = [
                'Patient monitor', 'Infusion Pump', 'Pulse Oximeter', 'Lap Laser System', 'Weighing Machine', 'Stadiometer', 'Stethoscope', 
                'ECG Machine', 'RFA (Radiofrequency)', 'Defibrillator', 'Glucometer', 'Syringe Pump', 'Autoclave Machine', 'Patient Monitor Trolley', 
                'Nebulizer', 'Suction Machine', 'BP Apparatus (Digital)', 'BP Apparatus (Mercury)', 'Oxygen Concentrator', 'BIPAP Machine', 'Ventilator', 
                'Ultrasound Machine', 'X-ray Machine', 'Centrifuge Machine', 'BIPAP/CPAP Mask', 'Oxygen Flowmeter', 'Anesthesia Machine', 'Autoclave', 'Thermometer (Digital)', 
                'C-Arm', 'CT Scan', 'Dialysis Machine', 'Endoscopy System', 'ENT Workstation', 'Examination Couch', 'Examination Light', 'Fluke Survey Meter', 
                'Gastroscope', 'Horizontal Sterilizer', 'Hygrometer', 'Laryngoscope', 'Manual BP Apparatus', 'Nebulizer Machine', 'OT Light', 'Patient Bed', 
                'Patient Warmer', 'PFT Machine', 'Portable OT Light', 'Pressure Injector', 'Spirometry', 'Suction Apparatus', 'Surgical Microscope', 'Table Mattress', 
                'Thermometer', 'Tourniquet Machine', 'UPS', 'Uroflowmeter', 'ABG Machine', 'Bone Densitometer', 'Capnograph', 
                'Cardiac Monitor', 'Central Monitor System', 'Crash Cart', 'CPAP Machine', 'Dental Chair', 'Dermatomes', 'ENT Microscope', 'Fetal Doppler', 
                'Fetal Monitor', 'Hot Air Oven', 'ICU Ventilator', 'Infant Incubator', 'IV Infusion Pump', 'Radiant Warmer', 'Refrigerator (Lab)', 'Slit Lamp', 
                'TMT Machine', 'Ultrasonic Cleaner', 'Hematology Analyzer', 'Infusion Warmer', 'Mammography Machine', 'Blood Gas Analyzer', 'Blood Bank Refrigerator', 
                'Syringe Destroyer', 'Laparoscope', 'Phacoemulsification Machine', 'Cryotherapy Unit', 'ECMO Machine', 'Colposcope', 'PET Scanner', 
                'Dermatoscope', 'Portable Blood Analyzer', 'Insulin Pump', 'Vital Signs Monitor', 'Pulse Lavage Unit', 'Body Composition Analyzer', 
                'Patient Lift', 'Transport Ventilator', 'Bladder Scanner', 'Electric Wheelchair', 'Ophthalmic Chair', 'Surgical Diathermy Unit', 
                'Phototherapy Unit', 'CPAP Cleaner Device', 'Air Mattress System', 'Rehabilitation Treadmill', 'ELISA Reader', 'ESR Analyzer', 
                'Tympanometer', 'Auto Refractor', 'Bone Drill', 'ETO Sterilizer', 'CPAP Cleaner (Ozone)', 'Muscle Stimulator', 'Oxygen Hood', 'Intraoral Camera', 
                'Electrotherapy Unit', 'Apex Locator', 'Portable CT Unit', 'Blood Culture Incubator' 
            ];
            equipmentNames.forEach(name => {
                const option = document.createElement('option');
                option.value = name;
                equipmentNamesList.appendChild(option);
            });
        }
        
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                if (detailsSection && addSection) {
                    detailsSection.style.display = 'none';
                    addSection.style.display = 'block';
                }
            });
        }
    
        if (addEquipmentForm) {
            addEquipmentForm.addEventListener('submit', async (e) => {
                e.preventDefault();

                // 1. Get ALL four required input values
                const equipmentName = document.getElementById('equipment-name').value;
                const department = document.getElementById('department').value;
                const equipmentId = document.getElementById('equipment-id').value;
                const lastMaintenanceDate = document.getElementById('last-maintenance-date').value;
                
                // 2. Construct the payload to match the backend Pydantic model (4 fields)
                const payload = {
                    "Equipment Name": equipmentName,
                    "Equipment ID": equipmentId,
                    "Department": department,
                    "Last Maintenance Date": lastMaintenanceDate // YYYY-MM-DD
                };

                // --- Start API Call ---
                try {
                    const response = await fetch('http://127.0.0.1:8000/predict', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });

                    const result = await response.json();
                    
                    if (!response.ok) {
                        throw new Error(result.error || `Server responded with status ${response.status}`);
                    }

                    // 3. Destructure all three predictions and full data
                    const { prediction, predicted_date, predicted_part, image_url, full_data, explanation } = result;
                    
                    const tableBody = document.getElementById('equipment-table-body');
                    const newRow = document.createElement('tr');
                    
                    // --- Display Logic: Mapping data to table columns ---
                    
                    // Variables derived from the response for cleaner display
                    const purchaseDate = full_data["Purchase_Date"] || '-'; 
                    const lastMaintDate = full_data["Last_Maintenance_Date"] || lastMaintenanceDate; 
                    const equipmentNameDisplay = full_data["Equipment Name"] || equipmentName;
                    const departmentDisplay = full_data["Department"] || department;
                    const equipmentIdDisplay = full_data["Equipment ID"] || equipmentId;
                    
                    // FINAL CORRECTED INNERHTML MAPPING (11 columns)
                    newRow.innerHTML = `
                        <td>${equipmentNameDisplay}</td>
                        <td>${departmentDisplay}</td>
                        <td>${equipmentIdDisplay}</td>
                                               
                        <td>${lastMaintDate}</td>                           
                                        
                        <td>${predicted_date || '-'}</td>                   
                        <td class="action-prediction-cell">${prediction || '-'}</td> 
                        <td class="explainable-ai-cell">${explanation || '-'}</td>  
                        <td><img src="http://localhost:8000${image_url}" alt="${equipmentNameDisplay}" style="width: 120px; height: 120px; object-fit: cover;"></td>
                    `;
                    
                    tableBody.appendChild(newRow);

                    // --- Update Metrics and Charts ---
                    const currentEquipmentName = full_data["Equipment Name"] || equipmentName;
                    if (!equipmentMetrics[currentEquipmentName]) {
                         equipmentMetrics[currentEquipmentName] = { used: 0, breakdown: 0, color: '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0') };
                    }
                    equipmentMetrics[currentEquipmentName].used += 1;
                    equipmentMetrics[currentEquipmentName].breakdown += Math.floor(Math.random() * 5); 
                    updateCharts();

                    if (detailsSection && addSection) {
                        addSection.style.display = 'none';
                        detailsSection.style.display = 'block';
                    }

                } catch (error) {
                    console.error('Prediction failed:', error);
                    alert(`Failed to get prediction: ${error.message}`);
                }
            });
        }
    }
    
    // Logic for the delete button (omitted for brevity, assume correct)
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            const tableBody = document.getElementById('equipment-table-body');
            
            if (tableBody.rows.length > 0) {
                const lastRow = tableBody.rows[tableBody.rows.length - 1];
                const equipmentName = lastRow.cells[0].textContent; 

                if (equipmentMetrics[equipmentName]) {
                    equipmentMetrics[equipmentName].used -= 1;
                    if (equipmentMetrics[equipmentName].used <= 0) {
                        delete equipmentMetrics[equipmentName];
                    }
                }
                
                tableBody.deleteRow(-1);
                updateCharts();

            } else {
                alert('No rows to delete.');
            }
        });
    }

    // FIX: Corrected logic for Dashboard/About Us toggle
    if (aboutUsLink && dashboardLink && dashboardMainContent && aboutUsContent) {
        aboutUsLink.addEventListener('click', (e) => {
            e.preventDefault();
            // Action: Show About Us, Hide Dashboard
            dashboardMainContent.style.display = 'none';
            aboutUsContent.style.display = 'block'; 
            aboutUsNavItem.classList.add('active');
            dashboardNavItem.classList.remove('active');
        });

        dashboardLink.addEventListener('click', (e) => {
            e.preventDefault();
            // Action: Show Dashboard, Hide About Us
            aboutUsContent.style.display = 'none'; 
            dashboardMainContent.style.display = 'flex'; 
            dashboardNavItem.classList.add('active');
            aboutUsNavItem.classList.remove('active');
        });
        
        // Set initial state: Dashboard active, About Us hidden
        dashboardMainContent.style.display = 'flex';
        aboutUsContent.style.display = 'none';
        dashboardNavItem.classList.add('active');
        aboutUsNavItem.classList.remove('active');
    }
});