import axios from 'axios'
const client = axios.create({ baseURL: '/api', timeout: 85000 })
export async function api(method, url, data) {
  const token = sessionStorage.getItem('codepath.token')
  try {
    const res = await client.request({
      method,
      url,
      data,
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    })
    if (res.data?.token) sessionStorage.setItem('codepath.token', res.data.token)
    if (url === '/users/logout') sessionStorage.removeItem('codepath.token')
    return res.data
  } catch (err) {
    if (err.response?.status === 401) sessionStorage.removeItem('codepath.token')
    throw Object.assign(
      new Error(
        err.response?.data?.message ||
          (err.response
            ? 'Check your entries or sign in again.'
            : 'Cannot reach CodePath. Check that the Spring server is running.'),
      ),
      { status: err.response?.status },
    )
  }
}
