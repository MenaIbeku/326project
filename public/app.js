const form = document.getElementById('space-form');
const submitButton = form.querySelector('button[type="submit"]');

const capacity = document.getElementById('capacity');
const capacitySlider = document.getElementById('capacity-slider');

// The endpoints mean unspecified and more than 1,000 (minimum 1,001).
function updateCapacityLabel() {
  const count = capacitySlider.valueAsNumber;
  const overLimit = capacitySlider.value === capacitySlider.max;
  const label = overLimit ? '1,000+' : count.toLocaleString('en-US');
  capacity.placeholder = overLimit ? '1,000+' : '';
  capacitySlider.setAttribute('aria-valuetext',
    count ? `${label} ${count === 1 ? 'person' : 'people'}` : 'Not specified');
}

capacitySlider.addEventListener('input', () => {
  const value = capacitySlider.value;
  capacity.value = value === '0' || value === capacitySlider.max ? '' : value;
  updateCapacityLabel();
});

capacity.addEventListener('input', () => {
  capacitySlider.value = capacity.validity.valid && capacity.value ? capacity.value : '0';
  updateCapacityLabel();
});

form.addEventListener('htmx:configRequest', (event) => {
  // The service accepts an omitted capacity but rejects an empty string.
  const { parameters } = event.detail;
  if (parameters.capacity !== '') return;
  if (capacitySlider.value === capacitySlider.max) parameters.capacity = capacitySlider.max;
  else delete parameters.capacity;
});

form.addEventListener('htmx:beforeRequest', () => {
  submitButton.setAttribute('aria-disabled', 'true');
  document.getElementById('form-error').textContent = '';
});

document.body.addEventListener('htmx:beforeSwap', (event) => {
  if (event.detail.xhr.getResponseHeader('HX-Retarget') === '#form-error') {
    // HTMX skips error responses by default, but these contain an HTML error partial.
    event.detail.shouldSwap = true;
    event.detail.isError = false;
  }
});

form.addEventListener('htmx:afterRequest', (event) => {
  submitButton.removeAttribute('aria-disabled');
  const { status } = event.detail.xhr;
  if (status === 201) {
    form.reset();
    updateCapacityLabel();
  } else if (status === 401) {
    document.getElementById('form-error').textContent = 'Please log in to add a study space.';
  } else if (status >= 400 && event.detail.xhr.getResponseHeader('HX-Retarget') !== '#form-error') {
    document.getElementById('form-error').textContent = status === 413
      ? 'Your submission is too large. Shorten the entries and try again.'
      : 'Could not save the study space. Please try again.';
  }
});

form.addEventListener('htmx:sendError', () => {
  document.getElementById('form-error').textContent =
    'Could not reach the server. Please check your connection and try again.';
});

const spaceList = document.getElementById('space-list');

spaceList.addEventListener('htmx:beforeSwap', (event) => {
  const card = event.target;
  if (!card.matches('li') || !event.detail.shouldSwap || !card.contains(document.activeElement)) return;

  // Keep keyboard focus in the list when the active card is removed.
  const next = card.nextElementSibling?.querySelector('a');
  const previous = card.previousElementSibling?.querySelector('a');
  (next || previous || submitButton).focus();
});

spaceList.addEventListener('htmx:afterRequest', (event) => {
  if (!event.target.matches('[hx-delete]')) return;
  const { status } = event.detail.xhr;
  if (status === 200) return;

  const messages = {
    0: 'Check your connection and refresh to see if the space was deleted.',
    401: 'Please log in to delete this study space.',
    403: 'Only the owner or an administrator can delete this study space.',
    404: 'This study space no longer exists. Refresh the page to update the list.'
  };
  event.target.closest('li').querySelector('[role="alert"]').textContent =
    messages[status] || 'Could not delete this study space. Please try again.';
});
