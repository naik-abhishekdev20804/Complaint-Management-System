
if (typeof window !== 'undefined') {
    window.editingComplaintId = null;
}

document.addEventListener('DOMContentLoaded', function() {
    if (!Auth.isAuthenticated()) {
        window.location.href = '../pages/login.html';
        return;
    }
});

async function editComplaint(id) {
    // Load complaint data and populate form
    try {
        const response = await fetch(`${API_BASE}/complaints`, {
            headers: Auth.getAuthHeaders()
        });
        
        if (response.ok) {
            const complaints = await response.json();
            const complaint = complaints.find(c => c.id === id);
            
            if (complaint) {
                // Set edit mode globally
                if (typeof window !== 'undefined') {
                    window.editingComplaintId = id;
                }
                
                // Update modal title
                const modalTitle = document.querySelector('#complaintModal h2');
                if (modalTitle) {
                    modalTitle.textContent = 'Edit Complaint';
                }
                
                // Update submit button text
                const submitBtn = document.querySelector('#complaintForm button[type="submit"]');
                if (submitBtn) {
                    submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Complaint';
                }
                
                // Populate form with complaint data
                document.getElementById('title').value = complaint.title || '';
                document.getElementById('description').value = complaint.description || '';
                document.getElementById('category').value = complaint.category || '';
                document.getElementById('priority').value = complaint.priority || 'medium';
                
                // Show modal
                document.getElementById('complaintModal').style.display = 'block';
            } else {
                showNotification('Complaint not found', 'error');
            }
        } else {
            showNotification('Error loading complaint', 'error');
        }
    } catch (error) {
        showNotification('Error loading complaint', 'error');
    }
}

async function updateComplaint(id, e) {
    e.preventDefault();
    e.stopPropagation();
    
    const formData = new FormData(e.target);
    const data = {
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        priority: formData.get('priority')
    };

    try {
        const response = await fetch(`${API_BASE}/complaints/${id}`, {
            method: 'PUT',
            headers: Auth.getAuthHeaders(),
            body: JSON.stringify(data)
        });

        if (response.ok) {
            showNotification('Complaint updated successfully!', 'success');
            
            // Reset edit mode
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
            
            // Close modal
            if (typeof closeComplaintModal === 'function') {
                closeComplaintModal();
            } else {
                document.getElementById('complaintModal').style.display = 'none';
                document.getElementById('complaintForm').reset();
            }
            
            // Reload complaints with current filters
            const statusFilter = document.getElementById('statusFilter')?.value || '';
            const categoryFilter = document.getElementById('categoryFilter')?.value || '';
            if (typeof loadComplaints === 'function') {
                loadComplaints({ status: statusFilter, category: categoryFilter });
            }
        } else {
            const result = await response.json();
            showNotification(result.message || 'Failed to update complaint', 'error');
        }
    } catch (error) {
        showNotification('Error updating complaint', 'error');
    }
}

