import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { wishlistApi } from '../../api/wishlistApi'
import { toast } from '../../lib/toast'

// ids of the signed-in reader's wishlist, shared by every heart button and the navbar badge.
// null = not loaded (visitor, or still loading)
export const loadWishlist = createAsyncThunk('wishlist/load', async () => (await wishlistApi.list()).map((entry) => entry.book.id))

// optimistic: the heart flips at once and flips back if the call fails (both calls are idempotent).
// A removal offers "Hoàn tác", which simply adds the book back.
export const toggleWishlist = createAsyncThunk('wishlist/toggle', async (bookId, { getState, dispatch }) => {
  const saved = getState().wishlist.ids?.includes(bookId)
  try {
    await (saved ? wishlistApi.remove(bookId) : wishlistApi.add(bookId))
  } catch (error) {
    toast.error('Không cập nhật được danh sách yêu thích. Vui lòng thử lại.')
    throw error
  }
  if (saved) {
    toast.success('Đã bỏ khỏi yêu thích.', { action: { label: 'Hoàn tác', onClick: () => dispatch(toggleWishlist(bookId)) } })
  }
})

export const clearWishlist = createAsyncThunk('wishlist/clear', async () => {
  try {
    await wishlistApi.clear()
  } catch (error) {
    toast.error('Không xóa được danh sách yêu thích. Vui lòng thử lại.')
    throw error
  }
})

const flip = (state, bookId) => {
  const ids = state.ids ?? []
  state.ids = ids.includes(bookId) ? ids.filter((id) => id !== bookId) : [...ids, bookId]
}

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState: { ids: null },
  reducers: {
    wishlistCleared(state) {
      state.ids = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadWishlist.fulfilled, (state, { payload }) => {
        state.ids = payload
      })
      .addCase(toggleWishlist.pending, (state, { meta }) => flip(state, meta.arg))
      .addCase(toggleWishlist.rejected, (state, { meta }) => flip(state, meta.arg))
      .addCase(clearWishlist.fulfilled, (state) => {
        state.ids = []
      })
  },
})

export const { wishlistCleared } = wishlistSlice.actions
export default wishlistSlice.reducer

// selector: true/false once the wishlist is loaded, null for visitors or while it loads
export const isInWishlist = (bookId) => (state) => (state.wishlist.ids ? state.wishlist.ids.includes(bookId) : null)
