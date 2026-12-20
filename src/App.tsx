import React, { useState, useMemo, useEffect, useRef } from 'react'
import L from 'leaflet'

// Types
interface Product {
  id: string
  name: string
  category: 'Signature' | 'Manual Brew' | 'Non-Coffee' | 'Pastry & Snack'
  note: string
  price: number
  badge?: string
  image: string
  rating: number
  reviewsCount: number
  tags: string[]
  caffeine: string
}

interface CartItem {
  id: string
  productId: string
  name: string
  price: number
  image: string
  sugar: 'Normal' | 'Less Sugar' | 'No Sugar'
  ice: 'Normal Ice' | 'Less Ice' | 'Hot'
  quantity: number
}

interface OrderSuccessData {
  orderId: string
  name: string
  phone: string
  total: number
  address: string
  items: string[]
  waUrl: string
}

// Zero-dependency pure SVG icons (100% React 19 safe)
type IconName =
  | 'coffee'
  | 'bag'
  | 'sparkles'
  | 'clock'
  | 'mapPin'
  | 'search'
  | 'arrowRight'
  | 'checkCircle'
  | 'star'
  | 'plus'
  | 'minus'
  | 'trash'
  | 'x'
  | 'bike'
  | 'building'
  | 'chevronDown'
  | 'message'
  | 'navigation'
  | 'externalLink'

function Icon({
  name,
  className = 'w-5 h-5',
  fill = 'none',
}: {
  name: IconName
  className?: string
  fill?: string
}) {
  const icons: Record<IconName, React.ReactNode> = {
    coffee: (
      <>
        <path d="M10 2v2" />
        <path d="M14 2v2" />
        <path d="M6 2v2" />
        <path d="M17 8h1a4 4 0 0 1 0 8h-1" />
        <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      </>
    ),
    bag: (
      <>
        <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
        <path d="M3 6h18" />
        <path d="M16 10a4 4 0 0 1-8 0" />
      </>
    ),
    sparkles: (
      <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="10" />
        <polyline points="12 6 12 12 16 14" />
      </>
    ),
    mapPin: (
      <>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <circle cx="12" cy="10" r="3" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </>
    ),
    arrowRight: (
      <>
        <path d="M5 12h14" />
        <path d="m12 5 7 7-7 7" />
      </>
    ),
    checkCircle: (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
    star: (
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    ),
    plus: (
      <>
        <path d="M5 12h14" />
        <path d="M12 5v14" />
      </>
    ),
    minus: <path d="M5 12h14" />,
    trash: (
      <>
        <path d="M3 6h18" />
        <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
        <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
        <line x1="10" x2="10" y1="11" y2="17" />
        <line x1="14" x2="14" y1="11" y2="17" />
      </>
    ),
    x: (
      <>
        <path d="M18 6 6 18" />
        <path d="m6 6 12 12" />
      </>
    ),
    bike: (
      <>
        <circle cx="18.5" cy="17.5" r="3.5" />
        <circle cx="5.5" cy="17.5" r="3.5" />
        <circle cx="15" cy="5" r="1" />
        <path d="M12 17.5V14l-3-3 4-3 2 3h2" />
      </>
    ),
    building: (
      <>
        <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
        <path d="M9 22v-4h6v4" />
        <path d="M8 6h.01" />
        <path d="M16 6h.01" />
        <path d="M12 6h.01" />
        <path d="M12 10h.01" />
        <path d="M12 14h.01" />
        <path d="M16 10h.01" />
        <path d="M16 14h.01" />
        <path d="M8 10h.01" />
        <path d="M8 14h.01" />
      </>
    ),
    chevronDown: <path d="m6 9 6 6 6-6" />,
    message: <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />,
    navigation: <polygon points="3 11 22 2 13 21 11 13 3 11" />,
    externalLink: (
      <>
        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
        <polyline points="15 3 21 3 21 9" />
        <line x1="10" x2="21" y1="14" y2="3" />
      </>
    ),
  }

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill={fill}
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  )
}

const PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    name: 'Aren Cloud Latte',
    category: 'Signature',
    note: 'Double shot espresso, gula aren organik murni, dengan topping cold cloud foam lembut gurih.',
    price: 22000,
    badge: 'Best Seller #1',
    image: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewsCount: 420,
    tags: ['Creamy', 'Gula Aren', 'Favorit Kantor'],
    caffeine: 'Medium',
  },
  {
    id: 'prod-2',
    name: 'Sea Salt Caramel Macchiato',
    category: 'Signature',
    note: 'Espresso robusta-arabika, homemade salted caramel syrup, & sea salt cream foam seimbang.',
    price: 24000,
    badge: 'Favorit Staff PHR',
    image: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewsCount: 310,
    tags: ['Savory Sweet', 'Salted Foam'],
    caffeine: 'Medium',
  },
  {
    id: 'prod-3',
    name: "Kopi Susu WE'TU (Klasik)",
    category: 'Signature',
    note: "Resep otentik WE'TU: Kopi bold mantap, susu kental gurih, manis pas untuk teman kerja seharian.",
    price: 20000,
    badge: 'Daily Booster',
    image: 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewsCount: 540,
    tags: ['Bold', 'Milky', 'Ekonomis'],
    caffeine: 'High',
  },
  {
    id: 'prod-4',
    name: 'V60 Gayo Winey Process',
    category: 'Manual Brew',
    note: 'Single origin Arabika Gayo fermentasi winey: Notes fermented grape, floral jasmine, & clean finish.',
    price: 28000,
    badge: 'Specialty Coffee',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    rating: 5.0,
    reviewsCount: 128,
    tags: ['Fruity', 'Floral', 'Pour Over'],
    caffeine: 'High',
  },
  {
    id: 'prod-5',
    name: 'Japanese Cold Drip Flores',
    category: 'Manual Brew',
    note: 'Drip manual di atas es batu kristal: karakter citrus segar, hint cocoa nibs, menyegarkan siang hari.',
    price: 26000,
    badge: 'Segar & Bersih',
    image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewsCount: 95,
    tags: ['Citrus', 'Iced Filter', 'Bright'],
    caffeine: 'Medium',
  },
  {
    id: 'prod-6',
    name: 'Uji Matcha Cloud Milk',
    category: 'Non-Coffee',
    note: 'Ceremonial grade matcha asli Kyoto dipadu susu segar dingin dan velvet cream foam di atasnya.',
    price: 25000,
    badge: 'Zero Coffee',
    image: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewsCount: 215,
    tags: ['Authentic Matcha', 'Earthy', 'Smooth'],
    caffeine: 'Low',
  },
  {
    id: 'prod-7',
    name: 'Espresso Tonic Sparkler',
    category: 'Signature',
    note: 'Perpaduan double ristretto segar dengan sparkling tonic water dan perasan jeruk nipis lokal.',
    price: 23000,
    badge: 'Mood Booster',
    image: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80',
    rating: 4.7,
    reviewsCount: 160,
    tags: ['Fizzy', 'Refreshing', 'Citrus'],
    caffeine: 'High',
  },
  {
    id: 'prod-8',
    name: 'French Butter Croissant',
    category: 'Pastry & Snack',
    note: 'Croissant renyah berlapis dengan butter Prancis murni, aroma gurih wangi, dipanggang tiap pagi.',
    price: 22000,
    badge: 'Fresh Daily',
    image: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80',
    rating: 4.9,
    reviewsCount: 190,
    tags: ['Flaky', '100% French Butter'],
    caffeine: 'Non-Caffeine',
  },
  {
    id: 'prod-9',
    name: 'Sea Salt Dark Choco Cookie',
    category: 'Pastry & Snack',
    note: 'Soft-baked cookie dengan lelehan 70% dark chocolate dan taburan kristal garam laut gurih.',
    price: 16000,
    badge: 'Teman Ngopi',
    image: 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?auto=format&fit=crop&w=800&q=80',
    rating: 4.8,
    reviewsCount: 145,
    tags: ['Rich Choco', 'Soft Baked'],
    caffeine: 'Non-Caffeine',
  },
]

const CATEGORIES = ['Semua', 'Signature', 'Manual Brew', 'Non-Coffee', 'Pastry & Snack'] as const

interface MapPickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelectLocation: (data: { address: string; mapsUrl: string; lat: number; lng: number }) => void
  initialLat?: number
  initialLng?: number
}

function MapPickerModal({
  isOpen,
  onClose,
  onSelectLocation,
  initialLat = 1.275,
  initialLng = 101.2167,
}: MapPickerModalProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)

  const [coords, setCoords] = useState<{ lat: number; lng: number }>({
    lat: initialLat,
    lng: initialLng,
  })
  const [addressName, setAddressName] = useState<string>('Memuat alamat lokasi...')
  const [isLoadingAddress, setIsLoadingAddress] = useState<boolean>(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<any[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isGpsLoading, setIsGpsLoading] = useState(false)

  const fetchAddress = async (lat: number, lng: number) => {
    setIsLoadingAddress(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
        { headers: { 'Accept-Language': 'id' } }
      )
      if (res.ok) {
        const data = await res.json()
        setAddressName(data.display_name || `Titik Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)}`)
      } else {
        setAddressName(`Titik Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)}`)
      }
    } catch {
      setAddressName(`Titik Koordinat: ${lat.toFixed(6)}, ${lng.toFixed(6)}`)
    } finally {
      setIsLoadingAddress(false)
    }
  }

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert('Browser Anda tidak mendukung deteksi lokasi otomatis.')
      return
    }
    setIsGpsLoading(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsGpsLoading(false)
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setCoords({ lat, lng })
        if (mapInstanceRef.current && markerRef.current) {
          mapInstanceRef.current.setView([lat, lng], 17)
          markerRef.current.setLatLng([lat, lng])
        }
        fetchAddress(lat, lng)
      },
      (err) => {
        setIsGpsLoading(false)
        alert('Gagal mendeteksi lokasi GPS: ' + (err.message || 'Izin lokasi tidak diberikan.'))
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    setIsSearching(true)
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQuery)}&format=json&limit=5&countrycodes=id`,
        { headers: { 'Accept-Language': 'id' } }
      )
      if (res.ok) {
        const data = await res.json()
        setSearchResults(data || [])
      }
    } catch (err) {
      console.error(err)
    } finally {
      setIsSearching(false)
    }
  }

  const selectSearchResult = (item: any) => {
    const lat = parseFloat(item.lat)
    const lng = parseFloat(item.lon)
    setCoords({ lat, lng })
    setAddressName(item.display_name)
    setSearchResults([])
    setSearchQuery('')
    if (mapInstanceRef.current && markerRef.current) {
      mapInstanceRef.current.setView([lat, lng], 17)
      markerRef.current.setLatLng([lat, lng])
    }
  }

  useEffect(() => {
    if (!isOpen) return

    const timer = setTimeout(() => {
      if (!mapContainerRef.current) return

      if (!mapInstanceRef.current) {
        const map = L.map(mapContainerRef.current).setView([coords.lat, coords.lng], 16)

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 19,
        }).addTo(map)

        const pinIcon = L.divIcon({
          className: 'custom-pin-marker',
          html: `
            <div style="transform: translate(-50%, -100%); position: relative;">
              <div style="width: 38px; height: 38px; background: #e8a756; border: 3px solid #2a1c12; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; box-shadow: 0 8px 24px rgba(0,0,0,0.5);">
                <div style="width: 14px; height: 14px; background: #2a1c12; border-radius: 50%;"></div>
              </div>
              <div style="width: 16px; height: 6px; background: rgba(0,0,0,0.3); border-radius: 50%; margin: 3px auto 0; filter: blur(1px);"></div>
            </div>
          `,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        })

        const marker = L.marker([coords.lat, coords.lng], {
          draggable: true,
          icon: pinIcon,
        }).addTo(map)

        marker.on('dragend', () => {
          const pos = marker.getLatLng()
          setCoords({ lat: pos.lat, lng: pos.lng })
          fetchAddress(pos.lat, pos.lng)
        })

        map.on('click', (e: L.LeafletMouseEvent) => {
          marker.setLatLng(e.latlng)
          setCoords({ lat: e.latlng.lat, lng: e.latlng.lng })
          fetchAddress(e.latlng.lat, e.latlng.lng)
        })

        mapInstanceRef.current = map
        markerRef.current = marker
        fetchAddress(coords.lat, coords.lng)
      } else {
        mapInstanceRef.current.invalidateSize()
      }
    }, 150)

    return () => {
      clearTimeout(timer)
    }
  }, [isOpen])

  const handleClose = () => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove()
      mapInstanceRef.current = null
      markerRef.current = null
    }
    setSearchResults([])
    setSearchQuery('')
    onClose()
  }

  const handleConfirm = () => {
    const mapsUrl = `https://www.google.com/maps?q=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`
    onSelectLocation({
      address: addressName,
      mapsUrl,
      lat: coords.lat,
      lng: coords.lng,
    })
    handleClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-[#2a1c12]/55 backdrop-blur-md animate-slide-down">
      <div className="bg-[#f6efe3] border border-[#e8a756]/30 rounded-3xl w-full max-w-2xl h-[90vh] max-h-[720px] flex flex-col overflow-hidden shadow-2xl relative">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#2a1c12]/12 flex items-center justify-between bg-[#fffaf1]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#e8a756]/20 text-[#9a4a1e] flex items-center justify-center">
              <Icon name="mapPin" className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#2a1c12]">
                Tandai Titik Pengantaran
              </h3>
              <p className="text-[11px] text-[#75624f]">
                Klik atau geser pin ke posisi meja / gedung / rumah Anda
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="w-8 h-8 rounded-full bg-[#2a1c12]/5 hover:bg-[#2a1c12]/15 text-[#2a1c12] flex items-center justify-center transition-colors"
          >
            <Icon name="x" className="w-4 h-4" />
          </button>
        </div>

        {/* Search & GPS Tool Bar */}
        <div className="p-3 bg-[#fffaf1] border-b border-[#2a1c12]/8 flex flex-col sm:flex-row gap-2 relative z-20">
          <form onSubmit={handleSearch} className="relative flex-1">
            <Icon name="search" className="w-4 h-4 text-[#75624f] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari gedung, jalan, atau area..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#fffaf1] border border-[#2a1c12]/20 focus:border-[#e8a756] rounded-xl pl-9 pr-16 py-2 text-xs text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSearching}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 bg-[#e8a756] hover:bg-[#d69645] text-black text-[11px] font-bold px-2.5 py-1 rounded-lg transition-colors"
            >
              {isSearching ? '...' : 'Cari'}
            </button>
          </form>

          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={isGpsLoading}
            className="bg-[#efe4d0] hover:bg-[#e6d8bf] border border-[#e8a756]/30 text-[#9a4a1e] px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <Icon name="navigation" className="w-3.5 h-3.5" />
            <span>{isGpsLoading ? 'Mendeteksi...' : '🎯 Lokasi GPS Saya'}</span>
          </button>

          {/* Autocomplete Search Dropdown */}
          {searchResults.length > 0 && (
            <div className="absolute top-full left-3 right-3 sm:right-36 mt-1 bg-[#fffaf1] border border-[#e8a756]/40 rounded-xl shadow-2xl overflow-hidden z-30 max-h-48 overflow-y-auto">
              {searchResults.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => selectSearchResult(item)}
                  className="w-full p-2.5 text-left text-xs text-[#4a3b2e] hover:text-[#2a1c12] hover:bg-[#efe4d0] border-b border-[#2a1c12]/8 last:border-b-0 flex items-start gap-2 transition-colors"
                >
                  <Icon name="mapPin" className="w-3.5 h-3.5 text-[#9a4a1e] shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{item.display_name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Map Container */}
        <div className="flex-1 w-full relative z-10 bg-[#fffaf1]">
          <div ref={mapContainerRef} className="w-full h-full" />
        </div>

        {/* Bottom Location Confirmation Box */}
        <div className="p-4 bg-[#fffaf1] border-t border-[#2a1c12]/12 space-y-3 relative z-20">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#e8a756]/20 text-[#9a4a1e] flex items-center justify-center shrink-0 mt-0.5">
              <Icon name="mapPin" className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0">
              <span className="text-[10px] text-[#9a4a1e] uppercase font-bold tracking-wider block">
                Titik Terpilih:
              </span>
              <p className="text-xs text-[#2a1c12] font-medium line-clamp-2 leading-relaxed">
                {isLoadingAddress ? (
                  <span className="text-[#75624f] italic">Mendeteksi alamat dari titik...</span>
                ) : (
                  addressName
                )}
              </p>
              <span className="text-[11px] text-[#75624f] font-mono mt-0.5 block">
                {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
              </span>
            </div>
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="w-1/3 py-3 rounded-xl text-xs font-bold bg-[#efe4d0] text-[#75624f] hover:text-[#2a1c12] transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 gold-gradient-bg text-black font-extrabold py-3 rounded-xl text-xs shadow-lg shadow-[#e8a756]/20 flex items-center justify-center gap-2 hover:opacity-95 transition-all"
            >
              <Icon name="checkCircle" className="w-4 h-4" />
              <span>Gunakan Titik Lokasi Ini</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function OrderSuccessModal({
  order,
  onClose,
  onFinish,
}: {
  order: OrderSuccessData | null
  onClose: () => void
  onFinish: () => void
}) {
  if (!order) return null

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="bg-[#f6efe3] border border-[#25d366]/40 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl p-6 sm:p-7 relative text-center">
        {/* Glow Header */}
        <div className="w-16 h-16 rounded-2xl bg-[#25d366]/20 text-[#1a7f43] flex items-center justify-center mx-auto mb-4 border border-[#25d366]/40 shadow-lg shadow-[#25d366]/15">
          <Icon name="message" className="w-8 h-8 fill-current" />
        </div>

        <span className="inline-block bg-[#25d366]/15 text-[#1a7f43] border border-[#25d366]/30 px-3 py-1 rounded-full text-xs font-bold tracking-wider uppercase mb-2">
          Pesanan #{order.orderId} Disiapkan
        </span>

        <h3 className="text-2xl font-black text-[#2a1c12] mb-2">
          Kirim Chat di WhatsApp! 📲
        </h3>
        <p className="text-xs text-[#75624f] leading-relaxed">
          Rincian pesanan sudah dibuat sesuai template. Pastikan Anda menekan tombol <b className="text-[#2a1c12]">Kirim</b> di WhatsApp agar pesanan resmi tercatat & diproses oleh Bot kami.
        </p>

        <div className="bg-[#fffaf1] border border-[#2a1c12]/12 rounded-2xl p-4 my-4 text-left space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#75624f]">Tujuan Bot WA</span>
            <span className="text-[#1a7f43] font-bold font-mono">+62 822-9567-6595</span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#75624f]">Pemesan</span>
            <span className="text-[#2a1c12] font-medium">{order.name}</span>
          </div>
          <div className="flex items-center justify-between text-xs pt-2 border-t border-[#2a1c12]/8">
            <span className="text-[#75624f]">Total Tagihan</span>
            <span className="text-[#9a4a1e] font-extrabold text-sm">Rp {order.total.toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Status Steps */}
        <div className="space-y-2 text-left bg-black/20 rounded-xl p-3.5 mb-5 border border-[#2a1c12]/8 text-xs">
          <div className="flex items-center gap-2 text-[#1a7f43]">
            <span className="w-4 h-4 rounded-full bg-[#25d366]/20 border border-[#25d366] text-[#1a7f43] font-bold flex items-center justify-center text-[10px] shrink-0">1</span>
            <span className="font-medium">Kirim chat template pesanan di WhatsApp</span>
          </div>
          <div className="flex items-center gap-2 text-[#75624f]">
            <span className="w-4 h-4 rounded-full bg-[#2a1c12]/10 text-[#75624f] font-bold flex items-center justify-center text-[10px] shrink-0">2</span>
            <span>Bot WA mencatat pesanan & membalas konfirmasi</span>
          </div>
          <div className="flex items-center gap-2 text-[#75624f]">
            <span className="w-4 h-4 rounded-full bg-[#2a1c12]/10 text-[#75624f] font-bold flex items-center justify-center text-[10px] shrink-0">3</span>
            <span>Barista meracik & mengantar pesanan Anda</span>
          </div>
        </div>

        {/* Buttons */}
        <div className="space-y-2.5">
          <a
            href={order.waUrl}
            target="_blank"
            rel="noreferrer"
            className="w-full bg-[#25d366] hover:bg-[#20ba59] text-black font-extrabold py-3.5 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#25d366]/20 transition-all cursor-pointer"
          >
            <Icon name="message" className="w-4 h-4 fill-black" />
            <span>Buka / Kirim WhatsApp Lagi</span>
          </a>

          <button
            type="button"
            onClick={onFinish}
            className="w-full bg-[#2a1c12]/10 hover:bg-[#2a1c12]/15 text-[#2a1c12] font-bold py-3 rounded-xl text-xs transition-colors cursor-pointer"
          >
            Selesai & Bersihkan Keranjang
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Pelacakan pesanan
// ---------------------------------------------------------------------------
// URL Web App Google Apps Script (berakhiran /exec). Isi lewat file .env: VITE_TRACK_API_URL=...
const TRACK_API_URL = import.meta.env.VITE_TRACK_API_URL as string | undefined
const LAST_ORDER_KEY = 'wetu:lastOrderId'
const TRACK_REFRESH_MS = 30000

type TrackStatus = 'diterima' | 'diproses' | 'diantar' | 'selesai' | 'dibatalkan'

interface TrackResult {
  orderId: string
  customer: string
  status: TrackStatus
  payment: 'pending' | 'approved' | 'rejected'
  items: string[]
  total: string
  createdAt: string
  updatedAt: string
}

const TRACK_STEPS: { key: TrackStatus; title: string; desc: string; icon: IconName }[] = [
  { key: 'diterima', title: 'Pesanan diterima', desc: 'Pesananmu sudah tercatat di sistem kami.', icon: 'bag' },
  { key: 'diproses', title: 'Sedang dibuat', desc: 'Barista kami sedang meracik pesananmu.', icon: 'coffee' },
  { key: 'diantar', title: 'Sedang diantar', desc: 'Runner kami menuju lokasimu.', icon: 'bike' },
  { key: 'selesai', title: 'Selesai', desc: 'Pesanan sudah sampai. Selamat menikmati!', icon: 'checkCircle' },
]

const PAYMENT_LABEL: Record<TrackResult['payment'], { text: string; cls: string }> = {
  pending: { text: 'Menunggu verifikasi pembayaran', cls: 'bg-[#e8a756]/25 text-[#7a4a12]' },
  approved: { text: 'Pembayaran terverifikasi', cls: 'bg-[#1a7f43]/15 text-[#1a7f43]' },
  rejected: { text: 'Pembayaran ditolak', cls: 'bg-[#b3261e]/15 text-[#b3261e]' },
}

function normalizeOrderId(raw: string): string {
  let id = raw.trim().toUpperCase().replace(/^#+/, '').replace(/\s+/g, '')
  if (/^\d+$/.test(id)) id = `WT-${id}`
  if (/^WT\d+$/.test(id)) id = `WT-${id.slice(2)}`
  return id
}

function formatTrackTime(iso: string): string {
  const d = new Date(iso)
  if (!iso || isNaN(d.getTime())) return ''
  return d.toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function TrackOrderSection() {
  const [input, setInput] = useState(() => {
    try {
      return localStorage.getItem(LAST_ORDER_KEY) || ''
    } catch {
      return ''
    }
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<TrackResult | null>(null)
  const [checkedAt, setCheckedAt] = useState<Date | null>(null)

  const fetchStatus = async (rawId: string, silent = false) => {
    const id = normalizeOrderId(rawId)
    if (!/^WT-[A-Z0-9]+$/.test(id)) {
      setError('Format ID tidak valid. Contoh: WT-1234')
      setResult(null)
      return
    }
    if (!TRACK_API_URL) {
      setError('Layanan pelacakan belum aktif. Silakan hubungi admin lewat WhatsApp.')
      setResult(null)
      return
    }

    if (!silent) {
      setLoading(true)
      setError(null)
    }
    try {
      const res = await fetch(`${TRACK_API_URL}?action=track&id=${encodeURIComponent(id)}`)
      const data = await res.json()
      if (data.ok) {
        setResult(data as TrackResult)
        setError(null)
        setCheckedAt(new Date())
        setInput(id)
      } else if (!silent) {
        setResult(null)
        setError(
          data.error === 'not_found'
            ? `Pesanan ${id} belum ditemukan. Pastikan chat konfirmasi sudah terkirim ke bot WhatsApp, lalu coba lagi.`
            : 'ID pesanan tidak valid. Contoh: WT-1234',
        )
      }
    } catch {
      if (!silent) {
        setResult(null)
        setError('Gagal menghubungi server. Periksa koneksi internet lalu coba lagi.')
      }
    } finally {
      if (!silent) setLoading(false)
    }
  }

  // Perbarui otomatis selama pesanan belum selesai/dibatalkan
  const activeId = result?.orderId
  const activeStatus = result?.status
  useEffect(() => {
    if (!activeId || activeStatus === 'selesai' || activeStatus === 'dibatalkan') return
    const timer = setInterval(() => fetchStatus(activeId, true), TRACK_REFRESH_MS)
    return () => clearInterval(timer)
  }, [activeId, activeStatus])

  const currentIndex = result ? TRACK_STEPS.findIndex((s) => s.key === result.status) : -1
  const cancelled = result?.status === 'dibatalkan'

  return (
    <section id="lacak" className="py-20 lg:py-28 bg-[#efe4d0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 grid lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#9a4a1e] mb-4">
            Lacak pesanan
          </p>
          <h2 className="font-display font-bold text-4xl md:text-5xl leading-tight tracking-tight mb-5">
            Sudah dibuat atau <em className="font-semibold text-[#9a4a1e]">belum?</em>
          </h2>
          <p className="text-[#5b4a3a] leading-relaxed mb-8 max-w-md">
            Masukkan ID pesananmu (contoh <span className="font-semibold">WT-1234</span>) untuk melihat sudah sampai tahap mana. Setiap status berubah, bot WhatsApp kami juga mengirim kabar langsung ke nomormu.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              fetchStatus(input)
            }}
            className="flex flex-col sm:flex-row gap-3 max-w-md"
          >
            <input
              type="text"
              inputMode="text"
              autoComplete="off"
              placeholder="WT-1234"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="ID pesanan"
              className="flex-1 bg-[#fffaf1] border border-[#2a1c12]/25 focus:border-[#2a1c12] rounded-full px-5 py-3.5 font-semibold tracking-wide uppercase placeholder:normal-case placeholder:font-normal placeholder-[#8c7b69] focus:outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-7 py-3.5 rounded-full bg-[#2a1c12] hover:bg-[#432a1a] disabled:opacity-50 disabled:cursor-not-allowed text-[#f6efe3] font-semibold transition-colors cursor-pointer"
            >
              {loading ? 'Mencari...' : 'Lacak'}
            </button>
          </form>

          {error && (
            <p role="alert" className="mt-4 text-sm text-[#b3261e] max-w-md leading-relaxed">
              {error}
            </p>
          )}
          <p className="mt-6 text-xs text-[#75624f] max-w-md leading-relaxed">
            ID pesanan ada di pesan konfirmasi WhatsApp dari bot. Kamu juga bisa membalas bot dengan <span className="font-semibold">status WT-1234</span>.
          </p>
        </div>

        <div className="lg:col-span-7">
          {!result ? (
            <div className="h-full min-h-64 rounded-3xl border border-dashed border-[#2a1c12]/25 flex items-center justify-center text-center p-10 text-[#75624f]">
              <p className="max-w-xs leading-relaxed">
                Status pesananmu akan muncul di sini setelah kamu memasukkan ID pesanan.
              </p>
            </div>
          ) : (
            <div className="bg-[#fffaf1] rounded-3xl border border-[#2a1c12]/10 p-6 sm:p-9">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#2a1c12]/12">
                <div>
                  <p className="text-xs text-[#75624f]">ID Pesanan</p>
                  <p className="font-display font-bold text-3xl">#{result.orderId}</p>
                  <p className="text-sm text-[#75624f] mt-1">
                    Atas nama {result.customer}
                    {formatTrackTime(result.createdAt) && <> · dipesan {formatTrackTime(result.createdAt)}</>}
                  </p>
                </div>
                <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${PAYMENT_LABEL[result.payment].cls}`}>
                  {PAYMENT_LABEL[result.payment].text}
                </span>
              </div>

              {cancelled ? (
                <div className="my-7 rounded-2xl bg-[#b3261e]/10 text-[#8c1d17] p-5 leading-relaxed">
                  <p className="font-bold mb-1">Pesanan dibatalkan</p>
                  <p className="text-sm">
                    Mohon maaf, pesanan ini dibatalkan. Balas chat bot dengan kata <span className="font-semibold">Admin</span> untuk dibantu langsung.
                  </p>
                </div>
              ) : (
                <ol className="my-7">
                  {TRACK_STEPS.map((step, i) => {
                    const done = i < currentIndex || result.status === 'selesai'
                    const current = i === currentIndex && result.status !== 'selesai'
                    return (
                      <li key={step.key} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <span
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                              done
                                ? 'bg-[#2a1c12] text-[#f6efe3]'
                                : current
                                  ? 'bg-[#e8a756] text-[#2a1c12] ring-4 ring-[#e8a756]/30'
                                  : 'border border-[#2a1c12]/25 text-[#8c7b69]'
                            }`}
                          >
                            <Icon name={done ? 'checkCircle' : step.icon} className="w-5 h-5" />
                          </span>
                          {i < TRACK_STEPS.length - 1 && (
                            <span className={`w-px flex-1 min-h-8 ${done ? 'bg-[#2a1c12]' : 'bg-[#2a1c12]/20'}`} />
                          )}
                        </div>
                        <div className={`pb-7 ${i === TRACK_STEPS.length - 1 ? 'pb-0' : ''}`}>
                          <p className={`font-bold ${done || current ? '' : 'text-[#8c7b69]'}`}>
                            {step.title}
                            {current && (
                              <span className="ml-2 text-[10px] uppercase tracking-wider bg-[#e8a756]/30 text-[#7a4a12] px-2 py-0.5 rounded-full align-middle">
                                Saat ini
                              </span>
                            )}
                          </p>
                          <p className={`text-sm mt-0.5 ${done || current ? 'text-[#5b4a3a]' : 'text-[#8c7b69]'}`}>
                            {step.desc}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              )}

              {result.items.length > 0 && (
                <div className="pt-6 border-t border-[#2a1c12]/12">
                  <p className="text-xs font-bold tracking-[0.14em] uppercase text-[#9a4a1e] mb-3">Isi pesanan</p>
                  <ul className="space-y-1.5 text-sm text-[#3d2c1f]">
                    {result.items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                  {result.total && result.total !== '-' && (
                    <p className="mt-4 text-sm font-bold flex justify-between">
                      <span>Total</span>
                      <span>{result.total}</span>
                    </p>
                  )}
                </div>
              )}

              <p className="mt-6 text-xs text-[#75624f]">
                {formatTrackTime(result.updatedAt) && <>Status diperbarui {formatTrackTime(result.updatedAt)}. </>}
                {checkedAt && <>Dicek {checkedAt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}. </>}
                {!cancelled && result.status !== 'selesai' && 'Halaman ini menyegarkan status otomatis.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

export default function App() {
  // State
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua')
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [isCartOpen, setIsCartOpen] = useState(false)
  const [notification, setNotification] = useState<string | null>(null)

  // Map Picker State
  const [isMapOpen, setIsMapOpen] = useState(false)
  const [selectedPin, setSelectedPin] = useState<{
    address: string
    mapsUrl: string
    lat: number
    lng: number
  } | null>(null)

  // Delivery Form State
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerNotes, setCustomerNotes] = useState('')
  const [orderSuccessModal, setOrderSuccessModal] = useState<OrderSuccessData | null>(null)

  const handleLocationPicked = (loc: {
    address: string
    mapsUrl: string
    lat: number
    lng: number
  }) => {
    setSelectedPin(loc)
    setDeliveryAddress(`${loc.address}\nLink Maps: ${loc.mapsUrl}`)
    showToast('📍 Titik lokasi peta berhasil disetel!')
  }

  // Item customization modal / drawer
  const [customizingProduct, setCustomizingProduct] = useState<Product | null>(null)
  const [custSugar, setCustSugar] = useState<'Normal' | 'Less Sugar' | 'No Sugar'>('Normal')
  const [custIce, setCustIce] = useState<'Normal Ice' | 'Less Ice' | 'Hot'>('Normal Ice')

  // Notification helper
  const showToast = (message: string) => {
    setNotification(message)
    setTimeout(() => {
      setNotification((curr) => (curr === message ? null : curr))
    }, 3200)
  }

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return PRODUCTS.filter((p) => {
      const matchCat = selectedCategory === 'Semua' || p.category === selectedCategory
      const matchQuery =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.note.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
      return matchCat && matchQuery
    })
  }, [selectedCategory, searchQuery])

  // Total cart calculation
  const totalCartCount = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.quantity, 0)
  }, [cart])

  const totalCartPrice = useMemo(() => {
    return cart.reduce((acc, item) => acc + item.price * item.quantity, 0)
  }, [cart])

  // Free delivery threshold: 3 cups
  const isFreeDelivery = totalCartCount >= 3

  // Add to cart
  const handleAddToCart = (product: Product, sugar = 'Normal' as any, ice = 'Normal Ice' as any) => {
    const existingIndex = cart.findIndex(
      (item) => item.productId === product.id && item.sugar === sugar && item.ice === ice,
    )

    if (existingIndex > -1) {
      const newCart = [...cart]
      newCart[existingIndex].quantity += 1
      setCart(newCart)
    } else {
      const newItem: CartItem = {
        id: `${product.id}-${sugar}-${ice}-${Date.now()}`,
        productId: product.id,
        name: product.name,
        price: product.price,
        image: product.image,
        sugar,
        ice,
        quantity: 1,
      }
      setCart([...cart, newItem])
    }
    showToast(`✅ ${product.name} dimasukkan ke pesanan tim!`)
    setCustomizingProduct(null)
  }

  const updateQuantity = (itemId: string, delta: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.id === itemId) {
            const nextQty = item.quantity + delta
            return nextQty > 0 ? { ...item, quantity: nextQty } : null
          }
          return item
        })
        .filter(Boolean) as CartItem[]
    })
  }

  const removeItem = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId))
    showToast('Item dihapus dari pesanan')
  }

  // Submit Order via WhatsApp Template
  const submitOrder = () => {
    if (cart.length === 0) {
      showToast('⚠️ Keranjang pesanan masih kosong!')
      return
    }

    if (!customerName.trim()) {
      showToast('⚠️ Mohon isi Nama Pemesan!')
      return
    }

    if (!deliveryAddress.trim()) {
      showToast('⚠️ Mohon isi Alamat atau tandai titik di peta!')
      return
    }

    const orderId = `WT-${Date.now().toString().slice(-4)}`
    const orderItemsSummary = cart.map((item) => {
      const customNote = item.price >= 20000 ? ` (${item.sugar}, ${item.ice})` : ''
      return `${item.quantity}x ${item.name}${customNote}`
    })

    const orderListText = cart
      .map((item) => {
        const customNote = item.price >= 20000 ? ` (${item.sugar}, ${item.ice})` : ''
        return `• ${item.quantity}x ${item.name}${customNote} - Rp ${(item.price * item.quantity).toLocaleString('id-ID')}`
      })
      .join('\n')

    const ongkirText = isFreeDelivery ? 'GRATIS (Promo 3+ Cup)' : 'Rp 5.000'
    const totalWithOngkir = isFreeDelivery ? totalCartPrice : totalCartPrice + 5000

    const formatTo08 = (phone: string) => {
      const clean = phone.replace(/\D/g, '')
      if (clean.startsWith('62')) {
        return '0' + clean.slice(2)
      }
      if (clean.startsWith('8')) {
        return '0' + clean
      }
      return clean
    }

    const formattedCustomerPhone = customerPhone.trim() ? formatTo08(customerPhone.trim()) : '-'

    const templateMessage =
      `*PESANAN KOPI WE'TU* ☕\n` +
      `*ID Pesanan:* #${orderId}\n\n` +
      `*Daftar Pesanan:*\n${orderListText}\n\n` +
      `--------------------------------\n` +
      `*Subtotal:* Rp ${totalCartPrice.toLocaleString('id-ID')}\n` +
      `*Ongkir:* ${ongkirText}\n` +
      `*TOTAL TAGIHAN:* Rp ${totalWithOngkir.toLocaleString('id-ID')}\n` +
      `--------------------------------\n\n` +
      `*DETAIL PENGANTARAN:*\n` +
      `👤 Pemesan: *${customerName.trim()}*\n` +
      `📱 No. WhatsApp: *${formattedCustomerPhone}*\n` +
      `📍 Alamat: *${deliveryAddress.trim()}*\n` +
      (selectedPin?.mapsUrl ? `🗺️ Link Maps: ${selectedPin.mapsUrl}\n` : '') +
      (customerNotes.trim() ? `📝 Catatan: ${customerNotes.trim()}\n` : '') +
      `\nHalo Bot WE'TU Kopi! Saya ingin konfirmasi pesanan ini. Mohon catat pesanan saya dan kirimkan info pembayaran QRIS ya. Terima kasih!`

    const waUrl = `https://wa.me/6282295676595?text=${encodeURIComponent(templateMessage)}`

    // Buka WhatsApp langsung ke bot WhatsApp dengan template pesan
    window.open(waUrl, '_blank')

    // Simpan ID agar otomatis terisi di fitur Lacak Pesanan
    try {
      localStorage.setItem(LAST_ORDER_KEY, `WT-${orderId.slice(3)}`)
    } catch {
      /* abaikan jika storage diblokir */
    }

    // Tampilkan modal panduan konfirmasi
    setOrderSuccessModal({
      orderId,
      name: customerName.trim(),
      phone: customerPhone.trim() || '-',
      total: totalWithOngkir,
      address: deliveryAddress.trim(),
      items: orderItemsSummary,
      waUrl,
    })

    showToast('📲 Membuka WhatsApp... Silakan kirim chat untuk konfirmasi!')
  }

  const handleFinishOrder = () => {
    setCart([])
    setCustomerNotes('')
    setOrderSuccessModal(null)
    setIsCartOpen(false)
  }

  const featured = PRODUCTS[0]
  const testimonials = [
    {
      name: 'Andi Setiawan',
      role: 'Reservoir Engineer',
      text: 'Kopi Aren Cloud-nya juara! Sangat membantu buat melek pas lagi review data bor di siang hari. Pengiriman cepat banget.',
      rating: 5,
    },
    {
      name: 'Sari Rahayu',
      role: 'Finance Dept',
      text: 'Suka banget sama Japanese Cold Drip-nya, clean dan seger. Akhirnya gak perlu turun gedung cuma buat cari kopi enak.',
      rating: 5,
    },
    {
      name: 'Budi Hartono',
      role: 'IT Support',
      text: 'Pelayanannya ramah, barista runner-nya hafal jalan pintas antar gedung. Cocok buat pesen barengan satu tim.',
      rating: 4,
    },
  ]

  return (
    <div className="min-h-screen bg-[#f6efe3] text-[#2a1c12] selection:bg-[#e8a756] selection:text-[#2a1c12]">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-6 right-6 z-[60] flex items-center gap-3 bg-[#2a1c12] text-[#f6efe3] px-5 py-3.5 rounded-xl shadow-2xl animate-slide-down">
          <Icon name="sparkles" className="w-5 h-5 text-[#e8a756] shrink-0" />
          <p className="text-sm font-medium">{notification}</p>
        </div>
      )}

      {/* Top Notice */}
      <div className="bg-[#2a1c12] py-2 px-4 text-center text-xs text-[#e9dcc6]">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
          <span className="font-semibold text-[#e8a756]">Promo ruang kerja</span>
          <span className="opacity-40">/</span>
          <span>Gratis ongkir antar ke ruangan untuk pemesanan minimal 3 cup</span>
          <a href="#menu" className="underline underline-offset-2 hover:text-white font-medium ml-1">
            Pesan sekarang
          </a>
        </div>
      </div>

      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#f6efe3]/90 backdrop-blur-md border-b border-[#2a1c12]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-4">
          <a href="#" className="flex items-center gap-3 group">
            <img
              src="/logo.png"
              alt="WE'TU Kopi Logo"
              className="w-11 h-11 rounded-full object-cover bg-white ring-1 ring-[#2a1c12]/15"
            />
            <div className="leading-tight">
              <span className="font-display font-bold text-xl tracking-tight text-[#2a1c12] block">
                WE'TU Kopi
              </span>
              <span className="text-[11px] text-[#75624f] hidden xl:block whitespace-nowrap">PHR Hub · Pertamina Hulu Rokan</span>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 lg:gap-10 text-sm font-semibold text-[#2a1c12] whitespace-nowrap">
            <a href="#menu" className="hover:text-[#9a4a1e] transition-colors">
              Menu
            </a>
            <a href="#lacak" className="hover:text-[#9a4a1e] transition-colors">
              Lacak Pesanan
            </a>
            <a href="#testimoni" className="hover:text-[#9a4a1e] transition-colors">
              Testimoni
            </a>
            <a href="#kontak" className="hover:text-[#9a4a1e] transition-colors">
              Kontak
            </a>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden xl:flex items-center gap-2 text-xs font-medium text-[#75624f] whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#2e9a57]"></span>
              <span>Buka · 07:30–15:00 WIB</span>
            </div>

            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-2 bg-[#2a1c12] hover:bg-[#432a1a] text-[#f6efe3] pl-4 pr-5 py-2.5 rounded-full text-sm font-semibold transition-colors cursor-pointer"
            >
              <Icon name="bag" className="w-4 h-4" />
              <span className="hidden sm:inline">Pesanan Kantor</span>
              {totalCartCount > 0 && (
                <span className="flex h-5 min-w-5 px-1 items-center justify-center rounded-full bg-[#e8a756] text-[11px] font-bold text-[#2a1c12]">
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-20 lg:pt-20 lg:pb-28 grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          <div className="lg:col-span-7 order-2 lg:order-1">
            <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#9a4a1e] mb-6">
              Specialty coffee untuk karyawan PHR
            </p>
            <h1 className="font-display font-bold text-5xl sm:text-6xl xl:text-7xl leading-[1.04] tracking-tight text-[#2a1c12] mb-7">
              Awali hari,
              <br />
              <em className="font-semibold text-[#9a4a1e]">lebih produktif.</em>
            </h1>
            <p className="text-lg text-[#5b4a3a] max-w-xl leading-relaxed mb-10">
              Racikan kopi pre-order yang diantar langsung ke meja kerja Anda di seluruh gedung Pertamina Hulu Rokan. Pesan lewat website, konfirmasi lewat WhatsApp.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 mb-14">
              <a
                href="#menu"
                className="px-7 py-4 rounded-full bg-[#e8a756] hover:bg-[#f0b469] text-[#2a1c12] font-bold flex items-center justify-center gap-2 group transition-colors"
              >
                <span>Lihat menu</span>
                <Icon name="arrowRight" className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="#lacak"
                className="px-7 py-4 rounded-full border border-[#2a1c12]/30 hover:border-[#2a1c12] text-[#2a1c12] font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                Lacak pesanan
              </a>
            </div>

            <dl className="grid grid-cols-3 max-w-lg border-t border-[#2a1c12]/15 pt-6 gap-4">
              <div>
                <dt className="text-xs text-[#75624f] mb-1">Pilihan menu</dt>
                <dd className="font-display text-3xl font-bold">{PRODUCTS.length}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#75624f] mb-1">Jam layanan</dt>
                <dd className="font-display text-3xl font-bold">07.30</dd>
              </div>
              <div>
                <dt className="text-xs text-[#75624f] mb-1">Gratis ongkir</dt>
                <dd className="font-display text-3xl font-bold">3 cup</dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-5 order-1 lg:order-2 relative">
            <div className="relative mx-auto max-w-md lg:max-w-none">
              <div className="aspect-[4/5] overflow-hidden rounded-t-[999px] rounded-b-3xl bg-[#ebe0cc]">
                <img
                  src={featured.image}
                  alt={featured.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="absolute -bottom-6 -left-2 sm:-left-8 bg-[#fffaf1] border border-[#2a1c12]/10 shadow-xl shadow-[#2a1c12]/10 rounded-2xl p-4 pr-6 max-w-[250px]">
                <span className="text-[10px] font-bold tracking-[0.16em] uppercase text-[#9a4a1e]">
                  {featured.badge}
                </span>
                <p className="font-display font-bold text-lg leading-tight mt-1">{featured.name}</p>
                <p className="text-sm text-[#75624f] mt-1">
                  Rp {featured.price.toLocaleString('id-ID')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* MENU */}
      <section id="menu" className="py-20 lg:py-28 bg-[#fffaf1] border-y border-[#2a1c12]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid lg:grid-cols-12 gap-8 mb-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#9a4a1e] mb-4">
                Daftar menu
              </p>
              <h2 className="font-display font-bold text-4xl md:text-5xl leading-tight tracking-tight">
                Pilih teman kerja
                <br />
                <em className="font-semibold text-[#9a4a1e]">terbaikmu hari ini.</em>
              </h2>
            </div>

            <div className="lg:col-span-7 flex flex-col justify-end gap-5">
              <div className="relative">
                <Icon name="search" className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4 text-[#75624f]" />
                <input
                  type="text"
                  placeholder="Cari kopi, rasa, atau kategori"
                  className="w-full bg-transparent border-0 border-b border-[#2a1c12]/30 focus:border-[#2a1c12] pl-7 pr-2 py-3 text-base text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none transition-colors"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#2a1c12] text-[#f6efe3]'
                        : 'border border-[#2a1c12]/25 text-[#2a1c12] hover:border-[#2a1c12]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Menu list */}
          <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-16">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="group grid grid-cols-[104px_1fr] sm:grid-cols-[132px_1fr] gap-4 sm:gap-6 py-7 border-t border-[#2a1c12]/15"
              >
                <div className="relative">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full aspect-square object-cover rounded-2xl"
                  />
                  {product.badge && (
                    <span className="absolute -top-2 -left-2 bg-[#e8a756] text-[#2a1c12] text-[9px] font-extrabold px-2 py-1 rounded-full uppercase tracking-wider">
                      {product.badge}
                    </span>
                  )}
                </div>

                <div className="flex flex-col min-w-0">
                  <div className="flex items-baseline gap-3">
                    <h3 className="font-display font-bold text-xl leading-tight">{product.name}</h3>
                    <span className="flex-1 border-b border-dotted border-[#2a1c12]/35 translate-y-[-4px] min-w-4" />
                    <span className="font-bold whitespace-nowrap">
                      Rp {product.price.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="text-sm text-[#5b4a3a] leading-relaxed mt-2 line-clamp-2">
                    {product.note}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-3 text-xs text-[#75624f]">
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2a1c12]">
                      <Icon name="star" className="w-3 h-3 text-[#c98a2b] fill-[#c98a2b]" />
                      {product.rating}
                      <span className="font-normal text-[#75624f]">({product.reviewsCount})</span>
                    </span>
                    <span>{product.tags.join(' · ')}</span>
                    <span className="font-semibold text-[#9a4a1e]">{product.caffeine} caffeine</span>
                  </div>
                  <div className="mt-4">
                    <button
                      onClick={() => setCustomizingProduct(product)}
                      className="inline-flex items-center gap-2 pl-3 pr-4 py-2 rounded-full border border-[#2a1c12]/30 hover:bg-[#2a1c12] hover:text-[#f6efe3] hover:border-[#2a1c12] text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <Icon name="plus" className="w-4 h-4" />
                      <span>Tambah pesanan</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="text-center py-20 space-y-3 border-t border-[#2a1c12]/15">
              <h3 className="font-display text-2xl font-bold">Menu tidak ditemukan</h3>
              <p className="text-[#75624f]">Coba keyword lain atau ganti kategori.</p>
            </div>
          )}
        </div>
      </section>

      {/* LACAK PESANAN */}
      <TrackOrderSection />

      {/* TESTIMONI */}
      <section id="testimoni" className="py-20 lg:py-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <p className="text-xs font-bold tracking-[0.18em] uppercase text-[#9a4a1e] mb-4">
            Testimoni
          </p>
          <h2 className="font-display font-bold text-4xl md:text-5xl leading-tight tracking-tight mb-14 max-w-2xl">
            Apa kata mereka tentang <em className="font-semibold text-[#9a4a1e]">mood booster</em> harian kami.
          </h2>

          <div className="grid lg:grid-cols-5 gap-6">
            <figure className="lg:col-span-3 bg-[#2a1c12] text-[#f6efe3] rounded-3xl p-8 sm:p-12 flex flex-col justify-between gap-10">
              <blockquote className="font-display text-2xl sm:text-3xl leading-snug">
                “{testimonials[0].text}”
              </blockquote>
              <figcaption className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#e8a756] text-[#2a1c12] flex items-center justify-center font-bold">
                  {testimonials[0].name[0]}
                </div>
                <div>
                  <p className="font-bold text-sm">{testimonials[0].name}</p>
                  <p className="text-xs text-[#cdbba2]">{testimonials[0].role}</p>
                </div>
              </figcaption>
            </figure>

            <div className="lg:col-span-2 flex flex-col gap-6">
              {testimonials.slice(1).map((t) => (
                <figure key={t.name} className="flex-1 border border-[#2a1c12]/15 rounded-3xl p-7 bg-[#fffaf1] flex flex-col justify-between gap-6">
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }).map((_, star) => (
                      <Icon
                        key={star}
                        name="star"
                        className={`w-4 h-4 ${star < t.rating ? 'text-[#c98a2b] fill-[#c98a2b]' : 'text-[#2a1c12]/20'}`}
                      />
                    ))}
                  </div>
                  <blockquote className="text-[#3d2c1f] leading-relaxed">“{t.text}”</blockquote>
                  <figcaption className="text-sm">
                    <span className="font-bold">{t.name}</span>
                    <span className="text-[#75624f]"> · {t.role}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer id="kontak" className="bg-[#2a1c12] text-[#e9dcc6] pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 mb-14">
            <div className="md:col-span-6 space-y-5">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="WE'TU Kopi Logo"
                  className="w-12 h-12 rounded-full object-cover bg-white"
                />
                <span className="font-display font-bold text-2xl text-[#f6efe3]">WE'TU Kopi</span>
              </div>
              <p className="text-sm leading-relaxed max-w-md text-[#cdbba2]">
                Menyajikan kopi kualitas kafe specialty langsung ke meja kerja Anda di area komplek perkantoran Pertamina Hulu Rokan. Praktis, cepat, dan segar setiap saat.
              </p>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e8a756]">Jelajahi</h5>
              <ul className="space-y-2 text-sm">
                <li>
                  <a href="#menu" className="hover:text-white transition-colors">Menu & harga</a>
                </li>
                <li>
                  <a href="#lacak" className="hover:text-white transition-colors">Lacak pesanan</a>
                </li>
                <li>
                  <a href="#testimoni" className="hover:text-white transition-colors">Testimoni</a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-4">
              <h5 className="text-xs font-bold uppercase tracking-[0.16em] text-[#e8a756]">Kontak & pemesanan</h5>
              <div className="space-y-3 text-sm">
                <p className="flex items-start gap-2.5">
                  <Icon name="message" className="w-4 h-4 mt-0.5 text-[#e8a756] shrink-0" />
                  <span>WhatsApp Barista: +62 822-9567-6595</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Icon name="mapPin" className="w-4 h-4 mt-0.5 text-[#e8a756] shrink-0" />
                  <span>Komplek Pertamina Hulu Rokan, Riau</span>
                </p>
                <p className="flex items-start gap-2.5">
                  <Icon name="clock" className="w-4 h-4 mt-0.5 text-[#e8a756] shrink-0" />
                  <span>Senin – Jumat, 07:30 – 15:00 WIB</span>
                </p>
                <p className="text-xs text-[#a99880] pt-1">
                  Untuk kerjasama catering & event kantor, hubungi admin via WA.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#a99880]">
            <p>© {new Date().getFullYear()} WE'TU Kopi. Hak Cipta Dilindungi.</p>
            <p>Didesain untuk seluruh pejuang produktif PHR.</p>
          </div>
        </div>
      </footer>

      {/* CUSTOMIZE PRODUCT MODAL */}
      {customizingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#2a1c12]/55 backdrop-blur-sm animate-slide-down">
          <div className="bg-[#fffaf1] border border-[#e8a756]/30 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl relative">
            <button
              onClick={() => setCustomizingProduct(null)}
              className="absolute top-4 right-4 text-[#75624f] hover:text-[#2a1c12] p-2"
            >
              <Icon name="x" className="w-5 h-5" />
            </button>

            {/* Header info */}
            <div className="flex gap-4 items-center">
              <img
                src={customizingProduct.image}
                alt={customizingProduct.name}
                className="w-20 h-20 rounded-2xl object-cover shrink-0 border border-[#2a1c12]/12"
              />
              <div>
                <span className="text-[10px] text-[#9a4a1e] font-bold uppercase">
                  {customizingProduct.category}
                </span>
                <h4 className="text-lg font-bold text-[#2a1c12]">
                  {customizingProduct.name}
                </h4>
                <span className="text-sm font-extrabold text-[#9a4a1e]">
                  Rp {customizingProduct.price.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            {/* Sugar Level Options */}
            {customizingProduct.price >= 20000 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#2a1c12] block">
                  Tingkat Kemanisan (Sugar Level):
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Normal', 'Less Sugar', 'No Sugar'] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => setCustSugar(s)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                        custSugar === s
                          ? 'bg-[#e8a756] text-black shadow-md'
                          : 'bg-[#efe4d0] text-[#75624f] border border-[#2a1c12]/8 hover:text-[#2a1c12]'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ice / Temperature Options */}
            {customizingProduct.price >= 20000 && (
              <div className="space-y-2">
                <label className="text-xs font-bold text-[#2a1c12] block">
                  Suhu Minuman:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Normal Ice', 'Less Ice', 'Hot'] as const).map((i) => (
                    <button
                      key={i}
                      onClick={() => setCustIce(i)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                        custIce === i
                          ? 'bg-[#e8a756] text-black shadow-md'
                          : 'bg-[#efe4d0] text-[#75624f] border border-[#2a1c12]/8 hover:text-[#2a1c12]'
                      }`}
                    >
                      {i}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="pt-2 flex gap-3">
              <button
                onClick={() => setCustomizingProduct(null)}
                className="w-1/3 py-3 rounded-xl text-xs font-bold bg-[#efe4d0] text-[#75624f] hover:text-[#2a1c12]"
              >
                Batal
              </button>
              <button
                onClick={() => handleAddToCart(customizingProduct, custSugar, custIce)}
                className="flex-1 gold-gradient-bg text-black font-extrabold py-3 rounded-xl text-xs shadow-lg shadow-[#e8a756]/20 flex items-center justify-center gap-2"
              >
                <Icon name="plus" className="w-4 h-4 stroke-[3]" />
                <span>Tambahkan ke Keranjang</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TEAM CART & OFFICE DELIVERY DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-[#2a1c12]/55 backdrop-blur-sm animate-slide-down">
          <div className="w-full max-w-lg bg-[#f6efe3] border-l border-[#2a1c12]/12 h-full flex flex-col shadow-2xl overflow-hidden">
            {/* Drawer Header */}
            <div className="p-6 border-b border-[#2a1c12]/12 flex items-center justify-between bg-[#fffaf1]">
              <div className="flex items-center gap-2.5">
                <Icon name="bag" className="w-5 h-5 text-[#9a4a1e]" />
                <div>
                  <h3 className="text-base font-extrabold text-[#2a1c12]">
                    Pesanan Kantor Tim Anda
                  </h3>
                  <span className="text-xs text-[#75624f]">
                    {totalCartCount} Item di dalam keranjang
                  </span>
                </div>
              </div>

              <button
                onClick={() => setIsCartOpen(false)}
                className="w-8 h-8 rounded-full bg-[#2a1c12]/5 hover:bg-[#2a1c12]/10 text-[#2a1c12] flex items-center justify-center transition-colors"
              >
                <Icon name="x" className="w-4 h-4" />
              </button>
            </div>

            {/* Free Delivery Meter */}
            <div className="bg-[#f1e6d2] px-6 py-3 border-b border-[#e8a756]/20">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className={isFreeDelivery ? 'text-[#1a7f43]' : 'text-[#9a4a1e]'}>
                  {isFreeDelivery
                    ? '🎉 Selamat! Gratis Ongkir Antar Ruangan Aktif'
                    : `Tambah ${3 - totalCartCount} cup lagi untuk GRATIS ongkir ruangan!`}
                </span>
                <span className="text-[#75624f]">{totalCartCount}/3 Cup</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#2a1c12]/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isFreeDelivery ? 'bg-[#25d366]' : 'bg-[#e8a756]'
                  }`}
                  style={{ width: `${Math.min((totalCartCount / 3) * 100, 100)}%` }}
                ></div>
              </div>
            </div>

            {/* Cart Items List */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="text-center py-16 space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#2a1c12]/5 text-[#75624f] flex items-center justify-center mx-auto">
                    <Icon name="bag" className="w-8 h-8 opacity-40" />
                  </div>
                  <h4 className="text-base font-bold text-[#2a1c12]">
                    Keranjang Pesanan Masih Kosong
                  </h4>
                  <p className="text-xs text-[#75624f] max-w-xs mx-auto">
                    Pilih minuman atau makanan dari menu untuk memesan bersama rekan satu ruangan kerja Anda.
                  </p>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="gold-gradient-bg text-black font-bold px-5 py-2.5 rounded-xl text-xs inline-flex items-center gap-1.5"
                  >
                    <span>Pilih Menu Sekarang</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="bg-[#fffaf1] border border-[#2a1c12]/8 rounded-2xl p-4 flex gap-4 items-center justify-between"
                    >
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#2a1c12]/12"
                      />
                      <div className="flex-1 min-w-0">
                        <h5 className="text-sm font-bold text-[#2a1c12] truncate">
                          {item.name}
                        </h5>
                        <p className="text-[11px] text-[#75624f]">
                          {item.sugar} · {item.ice}
                        </p>
                        <span className="text-xs font-extrabold text-[#9a4a1e]">
                          Rp {(item.price * item.quantity).toLocaleString('id-ID')}
                        </span>
                      </div>

                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2 bg-[#efe4d0] border border-[#2a1c12]/12 px-2 py-1 rounded-xl">
                        <button
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-6 h-6 rounded-lg bg-[#2a1c12]/5 hover:bg-[#2a1c12]/15 text-[#2a1c12] flex items-center justify-center transition-colors"
                        >
                          <Icon name="minus" className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-[#2a1c12] w-4 text-center">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-6 h-6 rounded-lg bg-[#e8a756] text-black flex items-center justify-center transition-colors"
                        >
                          <Icon name="plus" className="w-3 h-3 stroke-[3]" />
                        </button>
                      </div>

                      {/* Delete */}
                      <button
                        onClick={() => removeItem(item.id)}
                        className="text-[#8c7b69] hover:text-red-400 p-1 transition-colors"
                      >
                        <Icon name="trash" className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Delivery Destination Form */}
              {cart.length > 0 && (
                <div className="mt-6 pt-6 border-t border-[#2a1c12]/12 space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#9a4a1e] uppercase tracking-wider flex items-center gap-1.5">
                      <Icon name="mapPin" className="w-4 h-4" /> Alamat Pengantaran
                    </h4>
                    <button
                      type="button"
                      onClick={() => setIsMapOpen(true)}
                      className="inline-flex items-center gap-1.5 bg-[#e8a756]/15 hover:bg-[#e8a756]/25 border border-[#e8a756]/40 text-[#9a4a1e] px-2.5 py-1 rounded-lg text-xs font-bold transition-all shadow-sm active:scale-95 cursor-pointer"
                    >
                      <Icon name="mapPin" className="w-3.5 h-3.5" />
                      <span>{selectedPin ? 'Ubah Titik' : '📍 Tandai di Peta'}</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {/* Selected Pin Info Card */}
                    {selectedPin && (
                      <div className="p-2.5 rounded-xl bg-[#efe4d0] border border-[#e8a756]/35 flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="text-base leading-none mt-0.5">📍</span>
                          <div className="min-w-0">
                            <span className="text-[10px] text-[#9a4a1e] uppercase font-bold tracking-wider block">
                              Titik Peta Terpilih:
                            </span>
                            <p className="text-xs font-semibold text-[#2a1c12] line-clamp-2 leading-tight mt-0.5">
                              {selectedPin.address}
                            </p>
                            <a
                              href={selectedPin.mapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] text-[#9a4a1e] hover:underline inline-flex items-center gap-1 mt-1 font-mono"
                            >
                              <span>Buka Google Maps</span>
                              <Icon name="externalLink" className="w-2.5 h-2.5" />
                            </a>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsMapOpen(true)}
                          className="text-[11px] text-[#9a4a1e] font-bold underline shrink-0 hover:text-[#2a1c12] cursor-pointer pt-0.5"
                        >
                          Ubah
                        </button>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs text-[#75624f] font-medium">
                          Alamat Lengkap / Patokan Ruangan:
                        </label>
                        {!selectedPin && (
                          <button
                            type="button"
                            onClick={() => setIsMapOpen(true)}
                            className="text-[11px] text-[#9a4a1e] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <span>Pilih lewat Peta</span> →
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={2}
                        placeholder="Contoh: Jl. Rokan No. 12 / Gedung Lancang Lt. 3, atau klik 'Tandai di Peta'..."
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full bg-[#fffaf1] border border-[#2a1c12]/20 focus:border-[#e8a756] rounded-xl px-3 py-2.5 text-xs text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none resize-none"
                      />
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-[#75624f] font-medium block mb-1">
                          Nama Pemesan: <span className="text-[#9a4a1e]">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Nama lengkap Anda..."
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          className="w-full bg-[#fffaf1] border border-[#2a1c12]/20 focus:border-[#e8a756] rounded-xl px-3 py-2.5 text-xs text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs text-[#75624f] font-medium">
                            Nomor WhatsApp Pemesan: <span className="text-[#9a4a1e]">*</span>
                          </label>
                          <span className="text-[10px] text-[#1a7f43] font-bold bg-[#25d366]/15 border border-[#25d366]/30 px-1.5 py-0.5 rounded flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#25d366] animate-pulse"></span>
                            Konfirmasi Bot WA
                          </span>
                        </div>
                        <input
                          type="tel"
                          placeholder="Contoh: 081234567890 / 628..."
                          value={customerPhone}
                          onChange={(e) => setCustomerPhone(e.target.value)}
                          className="w-full bg-[#fffaf1] border border-[#2a1c12]/20 focus:border-[#e8a756] rounded-xl px-3 py-2.5 text-xs text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none font-mono"
                        />
                        <p className="text-[10px] text-[#75624f] mt-1 leading-relaxed">
                          *Nomor kontak pemesan yang tertera pada pesan konfirmasi WhatsApp ke Bot.
                        </p>
                      </div>

                      <div>
                        <label className="text-xs text-[#75624f] font-medium block mb-1">
                          Catatan Khusus (Opsional):
                        </label>
                        <input
                          type="text"
                          placeholder="Contoh: Titip di resepsionis / minta sedotan..."
                          value={customerNotes}
                          onChange={(e) => setCustomerNotes(e.target.value)}
                          className="w-full bg-[#fffaf1] border border-[#2a1c12]/20 focus:border-[#e8a756] rounded-xl px-3 py-2.5 text-xs text-[#2a1c12] placeholder-[#8c7b69] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer with WA Action */}
            {cart.length > 0 && (
              <div className="p-6 border-t border-[#2a1c12]/12 bg-[#fffaf1] space-y-4">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#75624f]">
                    <span>Subtotal ({totalCartCount} item)</span>
                    <span>Rp {totalCartPrice.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-[#75624f]">
                    <span>Ongkos Kirim Ruangan</span>
                    <span className={isFreeDelivery ? 'text-[#1a7f43] font-bold' : ''}>
                      {isFreeDelivery ? 'GRATIS' : 'Rp 5.000'}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-[#2a1c12] pt-2 border-t border-[#2a1c12]/12">
                    <span>Total Tagihan</span>
                    <span className="text-[#9a4a1e]">
                      Rp{' '}
                      {(isFreeDelivery
                        ? totalCartPrice
                        : totalCartPrice + 5000
                      ).toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={submitOrder}
                  className="w-full bg-[#25d366] hover:bg-[#20ba59] text-black font-extrabold py-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-xl shadow-[#25d366]/20 transition-all cursor-pointer"
                >
                  <Icon name="message" className="w-5 h-5 fill-black" />
                  <span>Kirim Konfirmasi Pesanan ke WhatsApp →</span>
                </button>

                <p className="text-[11px] text-center text-[#75624f] leading-tight">
                  📲 Pesanan Anda akan dialihkan ke WhatsApp sesuai template dan resmi tercatat setelah chat konfirmasi terkirim ke Bot.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Interactive Map Pin Picker Modal */}
      <MapPickerModal
        isOpen={isMapOpen}
        onClose={() => setIsMapOpen(false)}
        onSelectLocation={handleLocationPicked}
        initialLat={selectedPin ? selectedPin.lat : 1.275}
        initialLng={selectedPin ? selectedPin.lng : 101.2167}
      />

      {/* Order Confirmation Guide Modal */}
      <OrderSuccessModal
        order={orderSuccessModal}
        onClose={() => setOrderSuccessModal(null)}
        onFinish={handleFinishOrder}
      />
    </div>
  )
}
