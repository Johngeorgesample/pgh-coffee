import { TShop } from '@/types/shop-types'
import NearbyShops from './NearbyShops'
import { ShopNews } from './ShopNews'
import { ShopEvents } from './ShopEvents'
import QuickActionsBar from './QuickActionsBar'
import ClaimButton from './ClaimButton'
import ShopLocation from './ShopLocation'
import ShopRoaster from './ShopRoaster'
import PhotoGrid from './PhotoGrid'
import ShopAmenities from './ShopAmenities'
import ShopHours from './ShopHours'
import OwnerNote from './owner/OwnerNote'
import HoursSection from './owner/HoursSection'
import { AmenitiesSection, OwnerEditState, OwnerNoteSection, WebsiteSection } from './owner/OwnerEditing'

interface IProps {
  shop: TShop
  ownerEdit?: OwnerEditState
}

export default function PanelContent(props: IProps) {
  const { address, photos, amenities, roaster, uuid, name, verified, permanentlyClosed } = props.shop.properties
  const description = props.shop.properties.description?.trim()
  const coordinates = props.shop.geometry?.coordinates

  return (
    <div className="bg-[#FAF9F7] mb-8">
      {!permanentlyClosed && <QuickActionsBar shop={props.shop} />}

      {description && (
        <div className="px-4 sm:px-6 py-5 border-b border-stone-200">
          <p className="text-sm text-gray-600 leading-relaxed">{description}</p>
        </div>
      )}

      {props.ownerEdit ? (
        <>
          <OwnerNoteSection shop={props.shop} edit={props.ownerEdit} />
          <WebsiteSection shop={props.shop} edit={props.ownerEdit} />
        </>
      ) : (
        <OwnerNote shop={props.shop} />
      )}

      {roaster && (
        <div className="px-4 sm:px-6 py-5 border-b border-stone-200">
          <ShopRoaster roaster={roaster} />
        </div>
      )}

      {props.ownerEdit ? (
        <HoursSection shop={props.shop} edit={props.ownerEdit} />
      ) : (
        !permanentlyClosed && <ShopHours shop={props.shop} />
      )}

      {photos && <PhotoGrid photos={photos} />}

      {props.ownerEdit ? (
        <AmenitiesSection shop={props.shop} edit={props.ownerEdit} />
      ) : amenities && amenities?.length > 0 && (
        <div className="px-4 sm:px-6 py-5 border-b border-stone-200">
          <ShopAmenities amenities={amenities ?? []} shopId={uuid} canReport={!permanentlyClosed} />
        </div>
      )}

      {!permanentlyClosed && (
        <>
          <ShopNews shop={props.shop} />
          <ShopEvents shop={props.shop} />
        </>
      )}

      <div className="px-4 sm:px-6 py-5 border-b border-stone-200">
        <ShopLocation address={address} coordinates={coordinates} />
      </div>

      {!verified && !permanentlyClosed && (
        <div className="px-4 sm:px-6 py-5 border-b border-stone-200 flex items-center justify-between gap-3">
          <p className="text-sm text-gray-500">Work at {name}?</p>
          <ClaimButton href={`/claim?shop=${uuid}`} label="Claim this shop" />
        </div>
      )}

      <NearbyShops shop={props.shop} />
    </div>
  )
}
