import { useState } from 'react'
import { Armchair, Check, Info, Users } from 'lucide-react'
import { useNavigate } from 'react-router'
import { AppShell } from '../components/AppShell'
import { PageHeading } from '../components/PageHeading'
import { ActionButton } from '../components/ActionButton'
import { useBooking, type SeatChoice } from '../app/booking-context'

const zones = {
  A: {
    name: 'โซน A',
    detail: 'โต๊ะแยก 4 ที่นั่ง • จองทั้งโต๊ะ',
    type: 'โต๊ะแยก',
    capacity: 4,
    tables: ['A01', 'A02', 'A03', 'A04', 'A05', 'A06', 'A07', 'A08', 'A09', 'A10', 'A11', 'A12', 'A13', 'A14', 'A15', 'A16'],
    booked: [] as string[],
  },
  B: {
    name: 'โซน B',
    detail: 'โต๊ะยาว 8 ที่นั่ง • จองทั้งโต๊ะ',
    type: 'โต๊ะยาว',
    capacity: 8,
    tables: ['B01', 'B02', 'B03', 'B04', 'B05', 'B06', 'B07', 'B08', 'B09', 'B10', 'B11', 'B12'],
    booked: [] as string[],
  },
  C: {
    name: 'โซน C',
    detail: 'เลือกที่นั่งรายตำแหน่ง • สำหรับผู้จองรายบุคคล',
    type: 'ที่นั่งรายบุคคล',
    capacity: 1,
    tables: ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08'],
    booked: [] as string[],
  },
}

function WholeTable({
  table,
  capacity,
  type,
  booked,
  selected,
  onSelect,
}: {
  table: string
  capacity: number
  type: string
  booked: boolean
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      disabled={booked}
      onClick={onSelect}
      className={`relative rounded-2xl border p-4 text-left transition ${
        booked
          ? 'cursor-not-allowed border-[#e5e7e2] bg-[#f3f4f1] opacity-65'
          : selected
            ? 'border-[#145c3d] bg-[#edf5eb] ring-2 ring-[#145c3d]/15'
            : 'border-[#dfe7dc] bg-white hover:-translate-y-0.5 hover:border-[#8dad97] hover:shadow-md'
      }`}
    >
      {selected && (
        <span className="absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-[#145c3d] text-white">
          <Check size={14} />
        </span>
      )}
      <div className={`mb-4 flex ${capacity === 8 ? 'gap-1' : 'gap-2'}`}>
        {Array.from({ length: capacity }).map((_, index) => (
          <span
            key={index}
            className={`h-2.5 flex-1 rounded-full ${
              booked ? 'bg-[#c8cec6]' : selected ? 'bg-[#4e8e68]' : 'bg-[#c5d8c9]'
            }`}
          />
        ))}
      </div>
      <div className="rounded-lg bg-[#d8b27b] px-3 py-5 text-center shadow-inner">
        <span className="font-black text-[#5c4222]">โต๊ะ {table}</span>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs font-bold text-[#6c7f72]">
          {type} • {capacity} คน
        </span>
        <span className={`text-xs font-black ${booked ? 'text-[#9a655e]' : 'text-[#258154]'}`}>
          {booked ? 'จองแล้ว' : 'ว่าง'}
        </span>
      </div>
    </button>
  )
}

function IndividualTable({
  table,
  selected,
  onSelect,
}: {
  table: string
  selected: SeatChoice | null
  onSelect: (seat: string) => void
}) {
  const bookedSeats: number[] = []
  return (
    <div className="rounded-2xl border border-[#dfe7dc] bg-white p-4">
      <p className="mb-3 text-center text-xs font-black text-[#597062]">โต๊ะ {table}</p>
      <div className="grid grid-cols-[1fr_2.6fr_1fr] gap-2">
        <div className="grid gap-2">
          {[1, 2, 3, 4].map((seat) => (
            <Seat
              key={seat}
              number={seat}
              booked={bookedSeats.includes(seat)}
              selected={
                selected?.seats?.some(
                  (item) => item.table === table && item.seat === `ที่นั่ง ${seat}`,
                ) || false
              }
              onClick={() => onSelect(`ที่นั่ง ${seat}`)}
            />
          ))}
        </div>
        <div className="grid place-items-center rounded-xl bg-[#d8b27b] text-sm font-black text-[#5c4222]">
          {table}
        </div>
        <div className="grid gap-2">
          {[5, 6, 7, 8].map((seat) => (
            <Seat
              key={seat}
              number={seat}
              booked={bookedSeats.includes(seat)}
              selected={
                selected?.seats?.some(
                  (item) => item.table === table && item.seat === `ที่นั่ง ${seat}`,
                ) || false
              }
              onClick={() => onSelect(`ที่นั่ง ${seat}`)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function Seat({
  number,
  booked,
  selected,
  onClick,
}: {
  number: number
  booked: boolean
  selected: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={`ที่นั่ง ${number}`}
      disabled={booked}
      onClick={onClick}
      className={`grid h-9 place-items-center rounded-lg text-xs font-black transition ${
        booked
          ? 'cursor-not-allowed bg-[#e5e7e2] text-[#a4aaa1]'
          : selected
            ? 'bg-[#145c3d] text-white ring-2 ring-[#145c3d]/20'
            : 'bg-[#e5f0e4] text-[#347052] hover:bg-[#cfe3d1]'
      }`}
    >
      {number}
    </button>
  )
}

export function SeatSelectionPage() {
  const navigate = useNavigate()
  const booking = useBooking()
  const [zone, setZone] = useState<'A' | 'B' | 'C'>(booking.seat?.zone || 'A')
  const [selected, setSelected] = useState<SeatChoice | null>(booking.seat)
  const current = zones[zone]

  const continueBooking = () => {
    if (!selected) return
    booking.setSeat(selected)
    navigate('/confirmation')
  }

  const toggleIndividualSeat = (table: string, seat: string) => {
    const currentSeats = selected?.zone === 'C' ? selected.seats || [] : []
    const isSelected = currentSeats.some(
      (item) => item.table === table && item.seat === seat,
    )
    const nextSeats = isSelected
      ? currentSeats.filter((item) => !(item.table === table && item.seat === seat))
      : [...currentSeats, { table, seat }]

    if (nextSeats.length === 0) {
      setSelected(null)
      return
    }

    const tables = [...new Set(nextSeats.map((item) => item.table))]
    setSelected({
      zone: 'C',
      table: tables.join(', '),
      seats: nextSeats,
      capacity: nextSeats.length,
      type: current.type,
    })
  }

  return (
    <AppShell backTo="/select-time">
      <PageHeading
        eyebrow="ขั้นตอนที่ 2 จาก 3"
        title="เลือกโซน โต๊ะ และที่นั่ง"
        description="โซน A และ B เป็นการจองทั้งโต๊ะ ส่วนโซน C เลือกจองเป็นรายที่นั่ง"
        aside={
          booking.slot && (
            <div className="flex items-center gap-3 rounded-xl bg-[#174e37] px-4 py-3 text-white">
              <span className="grid size-9 place-items-center rounded-lg bg-white/10">
                <Users size={18} />
              </span>
              <div>
                <p className="text-[10px] font-bold text-[#bed3c6]">{booking.slot.grade}</p>
                <p className="text-sm font-black">{booking.slot.time}</p>
              </div>
            </div>
          )
        }
      />

      <div className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-[#dce5d9] bg-white p-2">
        {(Object.keys(zones) as Array<'A' | 'B' | 'C'>).map((zoneKey) => (
          <button
            type="button"
            key={zoneKey}
            onClick={() => setZone(zoneKey)}
            className={`rounded-xl px-3 py-3 text-center transition ${
              zone === zoneKey
                ? 'bg-[#145c3d] text-white shadow-md'
                : 'text-[#5e7566] hover:bg-[#f1f6ef]'
            }`}
          >
            <span className="block font-black">{zones[zoneKey].name}</span>
            <span className={`hidden text-xs sm:block ${zone === zoneKey ? 'text-[#c9ddcf]' : ''}`}>
              {zoneKey === 'A' ? 'โต๊ะ 4 คน' : zoneKey === 'B' ? 'โต๊ะ 8 คน' : 'เลือกที่นั่ง'}
            </span>
          </button>
        ))}
      </div>

      <section className="rounded-[24px] border border-[#dce5d9] bg-[#f9fbf8] p-5 sm:p-7">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black">{current.name}</h2>
            <p className="mt-1 text-sm text-[#6a7e70]">{current.detail}</p>
          </div>
          <div className="flex gap-4 text-xs font-bold text-[#64786a]">
            <span className="flex items-center gap-2">
              <i className="size-3 rounded-full bg-[#68a878]" /> ว่าง
            </span>
            <span className="flex items-center gap-2">
              <i className="size-3 rounded-full bg-[#c7cbc4]" /> จองแล้ว
            </span>
            <span className="flex items-center gap-2">
              <i className="size-3 rounded-full bg-[#145c3d]" /> ที่เลือก
            </span>
          </div>
        </div>

        {zone !== 'C' ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {current.tables.map((table) => (
              <WholeTable
                key={table}
                table={table}
                capacity={current.capacity}
                type={current.type}
                booked={current.booked.includes(table)}
                selected={selected?.table === table}
                onSelect={() =>
                  setSelected({
                    zone,
                    table,
                    capacity: current.capacity,
                    type: current.type,
                  })
                }
              />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {current.tables.map((table) => (
              <IndividualTable
                key={table}
                table={table}
                selected={selected}
                onSelect={(seat) => toggleIndividualSeat(table, seat)}
              />
            ))}
          </div>
        )}
      </section>

      <div className="sticky bottom-4 mt-6 flex flex-col gap-4 rounded-2xl border border-[#d6e1d3] bg-white/95 p-4 shadow-[0_14px_45px_rgba(38,72,50,0.14)] backdrop-blur sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#eef5eb] text-[#145c3d]">
            {selected ? <Armchair size={21} /> : <Info size={20} />}
          </span>
          <div>
            <p className="text-xs text-[#718477]">{selected ? 'รายการที่เลือก' : 'ยังไม่ได้เลือก'}</p>
            <p className="font-black">
              {selected
                ? selected.zone === 'C'
                  ? `โซน C • เลือกแล้ว ${selected.seats?.length || 0} ที่นั่ง จากโต๊ะ ${selected.table}`
                  : `โซน ${selected.zone} • โต๊ะ ${selected.table} • ทั้งโต๊ะ ${selected.capacity} คน`
                : 'กรุณาเลือกโต๊ะหรือที่นั่ง'}
            </p>
          </div>
        </div>
        <ActionButton disabled={!selected} onClick={continueBooking}>
          ตรวจสอบและยืนยัน
        </ActionButton>
      </div>
    </AppShell>
  )
}
