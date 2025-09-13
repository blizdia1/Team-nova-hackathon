import { registerWidget } from '@nextcloud/dashboard'

registerWidget('talk-room-widget', {
  title: 'Talk Room',
  render (el) {
    el.innerHTML = `
      <div id="talk-widget">
        <div id="messages" class="messages"></div>
        <div class="input-bar">
          <input type="text" id="msgInput" placeholder="Type a message..." />
          <button id="sendBtn">Send</button>
        </div>
      </div>
    `
    setupWidget('<ROOM_TOKEN>') // replace with your Talk room token
  }
})

async function fetchMessages(roomToken) {
    const res = await fetch(
      `/ocs/v2.php/apps/spreed/api/v1/room/${roomToken}/chat?limit=20`,
      { headers: { 'OCS-APIRequest': 'true' } }
    )
    const data = await res.json()
    return data.ocs.data
  }
  
  async function sendMessage(roomToken, message) {
    const res = await fetch(
      `/ocs/v2.php/apps/spreed/api/v1/room/${roomToken}/chat`,
      {
        method: 'POST',
        headers: {
          'OCS-APIRequest': 'true',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message })
      }
    )
    return await res.json()
  }
  
  async function reactMessage(roomToken, messageId, emoji) {
    await fetch(
      `/ocs/v2.php/apps/spreed/api/v1/room/${roomToken}/reaction/${messageId}`,
      {
        method: 'POST',
        headers: { 'OCS-APIRequest': 'true' },
        body: new URLSearchParams({ reaction: emoji })
      }
    )
  }

  function setupWidget(roomToken) {
    const msgContainer = document.getElementById('messages')
  
    async function renderMessages() {
      const messages = await fetchMessages(roomToken)
      msgContainer.innerHTML = messages.map(m => `
        <div class="msg">
          <strong>${m.actorDisplayName}:</strong> ${m.message}
          <span class="reactions">
            <button data-id="${m.id}" data-emoji="👍">👍</button>
            <button data-id="${m.id}" data-emoji="❤️">❤️</button>
            <button data-id="${m.id}" data-emoji="😂">😂</button>
          </span>
        </div>
      `).join('')
      msgContainer.scrollTop = msgContainer.scrollHeight
    }
  
    // Send message handler
    document.getElementById('sendBtn').addEventListener('click', async () => {
      const input = document.getElementById('msgInput')
      if (input.value.trim()) {
        await sendMessage(roomToken, input.value)
        input.value = ''
        renderMessages()
      }
    })
  
    // React handler (event delegation)
    msgContainer.addEventListener('click', async (e) => {
      if (e.target.tagName === 'BUTTON' && e.target.dataset.id) {
        await reactMessage(roomToken, e.target.dataset.id, e.target.dataset.emoji)
        renderMessages()
      }
    })
  
    // Poll every 5s
    setInterval(renderMessages, 5000)
    renderMessages()
  }
  