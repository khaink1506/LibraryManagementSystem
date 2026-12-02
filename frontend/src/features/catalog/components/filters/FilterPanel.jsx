import Autocomplete from '@mui/material/Autocomplete'
import Button from '@mui/material/Button'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import RadioGroup from '@mui/material/RadioGroup'
import Slider from '@mui/material/Slider'
import TextField from '@mui/material/TextField'
import { useEffect, useState } from 'react'
import { bookApi } from '../../../../api/bookApi'
import { AVAILABILITY, RATINGS } from '../../catalogFilters'
import GenreFilterTree from './GenreFilterTree'

function Section({ title, children }) {
  return (
    <section className="border-b border-line py-5 first:pt-0 last:border-b-0">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

// searchable multi-select; options come from the server as the reader types (debounced)
function AuthorPicker({ value, onChange }) {
  const [input, setInput] = useState('')
  const [options, setOptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      bookApi
        .authors(input)
        .then((authors) => active && setOptions(authors))
        .catch(() => {})
        .finally(() => active && setLoading(false))
    }, 250)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [input, open])

  const counts = Object.fromEntries(options.map((option) => [option.name, option.bookCount]))

  return (
    <Autocomplete
      multiple
      size="small"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      options={options.map((option) => option.name)}
      value={value}
      onChange={(_, next) => onChange(next)}
      inputValue={input}
      onInputChange={(_, next, reason) => reason !== 'reset' && setInput(next)}
      // the server already filtered by the typed text
      filterOptions={(names) => names}
      loading={loading}
      loadingText="Đang tìm..."
      noOptionsText="Không tìm thấy tác giả"
      renderOption={({ key, ...props }, name) => (
        <li key={key} {...props}>
          <span className="flex-1 truncate">{name}</span>
          {counts[name] != null && <span className="tabular ml-2 text-xs text-muted">{counts[name]}</span>}
        </li>
      )}
      renderInput={(params) => <TextField {...params} placeholder={value.length ? '' : 'Tìm tác giả...'} />}
    />
  )
}

function Radios({ value, onChange, options, label }) {
  return (
    <RadioGroup value={value} onChange={(event) => onChange(event.target.value)} aria-label={label}>
      {options.map((option) => (
        <FormControlLabel
          key={option.value}
          value={option.value}
          control={<Radio size="small" className="!p-1.5" />}
          label={<span className="text-sm">{option.label}</span>}
          className="!-my-0.5"
        />
      ))}
    </RadioGroup>
  )
}

// draft: see catalogFilters.draftFromParams; nothing reaches the URL until onApply
export default function FilterPanel({ draft, onChange, tree, yearRange, onApply, onClear }) {
  const update = (changes) => onChange({ ...draft, ...changes })
  const hasYears = yearRange?.min != null && yearRange.max != null && yearRange.min < yearRange.max
  const years = hasYears ? [draft.yearFrom ?? yearRange.min, draft.yearTo ?? yearRange.max] : null

  return (
    <div className="flex flex-col">
      <Section title="Thể loại">
        {tree ? (
          <GenreFilterTree tree={tree} selected={draft.genreIds} onChange={(genreIds) => update({ genreIds })} />
        ) : (
          <div className="space-y-2" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-6" />
            ))}
          </div>
        )}
      </Section>

      <Section title="Tác giả">
        <AuthorPicker value={draft.authors} onChange={(authors) => update({ authors })} />
      </Section>

      <Section title="Tình trạng">
        <Radios label="Tình trạng" value={draft.availability} options={AVAILABILITY} onChange={(availability) => update({ availability })} />
      </Section>

      <Section title="Đánh giá">
        <Radios label="Đánh giá" value={draft.minRating} options={RATINGS} onChange={(minRating) => update({ minRating })} />
      </Section>

      {hasYears && (
        <Section title="Năm xuất bản">
          <div className="px-2">
            <Slider
              value={years}
              min={yearRange.min}
              max={yearRange.max}
              onChange={(_, [from, to]) =>
                // the full range means "no year filter"
                update({ yearFrom: from === yearRange.min ? null : from, yearTo: to === yearRange.max ? null : to })
              }
              valueLabelDisplay="auto"
              disableSwap
              getAriaLabel={(index) => (index === 0 ? 'Từ năm' : 'Đến năm')}
            />
          </div>
          <p className="tabular flex justify-between text-xs text-muted">
            <span>{years[0]}</span>
            <span>{years[1]}</span>
          </p>
        </Section>
      )}

      <div className="flex gap-2 pt-5">
        <Button variant="contained" fullWidth onClick={onApply}>
          Áp dụng
        </Button>
        <Button variant="outlined" fullWidth onClick={onClear}>
          Xóa tất cả
        </Button>
      </div>
    </div>
  )
}
