document.addEventListener('DOMContentLoaded', function() {
    if (!Auth.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }

    const user = Auth.getUser();
    updateUIForUser(user);
    loadDashboardData();
    loadComplaints();

    // Event listeners
    document.getElementById('logoutBtn')?.addEventListener('click', handleLogout);
    document.getElementById('newComplaintBtn')?.addEventListener('click', showComplaintModal);
    document.getElementById('complaintForm')?.addEventListener('submit', handleComplaintSubmit);
    document.getElementById('closeModal')?.addEventListener('click', closeComplaintModal);
});

function updateUIForUser(user) {
    // Update welcome message
    const welcomeElement = document.getElementById('welcomeMessage');
    if (welcomeElement) {
        welcomeElement.textContent = `Welcome, ${user.username} (${user.role})`;
    }

    // Show/hide elements based on role
    if (user.role === 'admin') {
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = 'block';
        });
        // Hide "New Complaint" button for admin
        const newComplaintBtn = document.getElementById('newComplaintBtn');
        if (newComplaintBtn) {
            newComplaintBtn.style.display = 'none';
        }
    } else {
        document.querySelectorAll('.admin-only').forEach(el => {
            el.style.display = 'none';
        });
        // Show "New Complaint" button for students and staff
        const newComplaintBtn = document.getElementById('newComplaintBtn');
        if (newComplaintBtn) {
            newComplaintBtn.style.display = 'inline-flex';
        }
    }
}

async function loadDashboardData() {
    const user = Auth.getUser();
    
    if (user.role === 'admin') {
        try {
            const response = await fetch(`${API_BASE}/users/stats`, {
                headers: Auth.getAuthHeaders()
            });
            
            if (response.ok) {
                const stats = await response.json();
                updateAdminStats(stats);
            }
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    } else {
        // Load user-specific stats
        updateUserStats();
    }
}

function updateAdminStats(stats) {
    document.getElementById('totalComplaints').textContent = stats.totalComplaints || 0;
    document.getElementById('pendingComplaints').textContent = stats.pendingComplaints || 0;
    document.getElementById('resolvedComplaints').textContent = stats.resolvedComplaints || 0;
    document.getElementById('totalUsers').textContent = stats.usersCount || (stats.studentsCount || 0) + (stats.staffCount || 0);
}

function updateUserStats() {
    // Implement user-specific stats if needed
}

async function loadComplaints(filters = {}) {
    try {
        const queryString = new URLSearchParams(filters).toString();
        const response = await fetch(`${API_BASE}/complaints?${queryString}`, {
            headers: Auth.getAuthHeaders()
        });
        
        if (response.ok) {
            const complaints = await response.json();
            displayComplaints(complaints);
        }
    } catch (error) {
        console.error('Error loading complaints:', error);
        showNotification('Error loading complaints', 'error');
    }
}

function displayComplaints(complaints) {
    const tbody = document.getElementById('complaintsTable');
    if (!tbody) return;

    tbody.innerHTML = '';
    const user = Auth.getUser();
    const isAdmin = user.role === 'admin';

    complaints.forEach(complaint => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>${complaint.title}</td>
            <td>${complaint.description}</td>
            <td>
                <span class="status-badge status-${complaint.status}">
                    ${complaint.status.charAt(0).toUpperCase() + complaint.status.slice(1)}
                </span>
            </td>
            <td>${complaint.category}</td>
            <td>${complaint.priority}</td>
            <td>${new Date(complaint.created_at).toLocaleDateString()}</td>
            <td>
                ${!isAdmin ? `
                    <button class="btn btn-outline btn-sm" onclick="editComplaint(${complaint.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-error btn-sm" onclick="deleteComplaint(${complaint.id})">
                        <i class="fas fa-trash"></i>
                    </button>
                ` : ''}
                ${isAdmin ? `
                    <button class="btn btn-success btn-sm" onclick="updateStatus(${complaint.id}, 'approved')">
                        <i class="fas fa-check"></i>
                    </button>
                    <button class="btn btn-warning btn-sm" onclick="updateStatus(${complaint.id}, 'rejected')">
                        <i class="fas fa-times"></i>
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="updateStatus(${complaint.id}, 'resolved')">
                        <i class="fas fa-check-circle"></i> Resolve
                    </button>
                ` : ''}
            </td>
        `;
        
        tbody.appendChild(row);
    });
}

function showComplaintModal() {
    // Reset edit mode when opening modal for new complaint
    if (typeof window !== 'undefined') {
        window.editingComplaintId = null;
    }
    // Reset modal title
    const modalTitle = document.querySelector('#complaintModal h2');
    if (modalTitle) {
        modalTitle.textContent = 'Submit New Complaint';
    }
    // Reset submit button text
    const submitBtn = document.querySelector('#complaintForm button[type="submit"]');
    if (submitBtn) {
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Complaint';
    }
    document.getElementById('complaintModal').style.display = 'block';
}

function closeComplaintModal() {
    document.getElementById('complaintModal').style.display = 'none';
    document.getElementById('complaintForm').reset();
    // Reset edit mode if it exists
    if (typeof window !== 'undefined' && window.editingComplaintId !== undefined) {
        window.editingComplaintId = null;
        // Reset modal title
        const modalTitle = document.querySelector('#complaintModal h2');
        if (modalTitle) {
            modalTitle.textContent = 'Submit New Complaint';
        }
        // Reset submit button text
        const submitBtn = document.querySelector('#complaintForm button[type="submit"]');
        if (submitBtn) {
            submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Complaint';
        }
    }
}

async function handleComplaintSubmit(e) {
    e.preventDefault();
    
    // Check if we're in edit mode (set by complaints.js)
    if (typeof window !== 'undefined' && window.editingComplaintId !== null && window.editingComplaintId !== undefined) {
        // If updateComplaint function exists, call it instead
        if (typeof updateComplaint === 'function') {
            await updateComplaint(window.editingComplaintId, e);
        }
        return;
    }
    
    const formData = new FormData(e.target);
    const data = {
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        priority: formData.get('priority')
    };

    try {
        const response = await fetch(`${API_BASE}/complaints`, {
            method: 'POST',
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (response.ok) {
            showNotification('Complaint submitted successfully!', 'success');
            closeComplaintModal();
            const statusFilter = document.getElementById('statusFilter')?.value || '';
            const categoryFilter = document.getElementById('categoryFilter')?.value || '';
            loadComplaints({ status: statusFilter, category: categoryFilter });
        } else {
            showNotification(result.message || 'Failed to submit complaint', 'error');
            console.error('Complaint submission error:', result);
        }
    } catch (error) {
        console.error('Complaint submission error:', error);
        showNotification('Network error. Please check if the backend server is running.', 'error');
    }
}

async function deleteComplaint(id) {
    if (!confirm('Are you sure you want to delete this complaint?')) {
        return;
    }

    try {
        const response = await fetch(`${API_BASE}/complaints/${id}`, {
            method: 'DELETE',
            headers: Auth.getAuthHeaders()
        });

        if (response.ok) {
            showNotification('Complaint deleted successfully!', 'success');
            loadComplaints();
        } else {
            const result = await response.json();
            showNotification(result.message, 'error');
        }
    } catch (error) {
        showNotification('Error deleting complaint', 'error');
    }
}

async function updateStatus(id, status) {
    try {
        const response = await fetch(`${API_BASE}/complaints/${id}/status`, {
            method: 'PATCH',
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify({ status })
        });

        if (response.ok) {
            showNotification(`Complaint ${status} successfully!`, 'success');
            // Reload complaints with current filters to maintain filter state
            const statusFilter = document.getElementById('statusFilter')?.value || '';
            const categoryFilter = document.getElementById('categoryFilter')?.value || '';
            loadComplaints({ status: statusFilter, category: categoryFilter });
        } else {
            const result = await response.json();
            showNotification(result.message, 'error');
        }
    } catch (error) {
        showNotification('Error updating status', 'error');
    }
}

function handleLogout() {
    Auth.logout();
}

// Filter complaints
function filterComplaints() {
    const status = document.getElementById('statusFilter').value;
    const category = document.getElementById('categoryFilter').value;
    
    loadComplaints({ status, category });
}

