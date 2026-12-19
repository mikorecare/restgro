export type Region = {
  code: "GA" | "FL" | "AL" | "MS" | "SC" | "NC" | "VA";
  name: string;
  fips: string;
  landmark: string;
  point: [number, number];
  description: string;
  color: number;
};

export const regions: Region[] = [
  { code: "MS", name: "Mississippi", fips: "28", landmark: "Biloxi Lighthouse", point: [-89.85, 32.7], color: 0x87c8d1, description: "Explore commercial equipment delivery and freight options for your Mississippi facility." },
  { code: "AL", name: "Alabama", fips: "01", landmark: "Vulcan Statue", point: [-86.85, 33.5], color: 0x9bd5dd, description: "RestGro can help coordinate equipment transport for restaurants, grocery stores, and convenience stores in Alabama." },
  { code: "GA", name: "Georgia", fips: "13", landmark: "Forsyth Park Fountain", point: [-83.4, 33.3], color: 0x6dcee7, description: "Our home state. RestGro is headquartered in Moultrie, Georgia, and supports commercial equipment and kitchen projects." },
  { code: "SC", name: "South Carolina", fips: "45", landmark: "Rainbow Row", point: [-80.6, 33.9], color: 0x9bd5dd, description: "Connect with RestGro for delivery planning and commercial kitchen equipment support in South Carolina." },
  { code: "NC", name: "North Carolina", fips: "37", landmark: "Biltmore Estate", point: [-80.8, 35.7], color: 0x87c8d1, description: "Plan freight and equipment delivery for your North Carolina foodservice project with RestGro." },
  { code: "VA", name: "Virginia", fips: "51", landmark: "Monticello", point: [-78.8, 37.55], color: 0x9bd5dd, description: "Ask our team about freight coordination and equipment delivery options for Virginia." },
  { code: "FL", name: "Florida", fips: "12", landmark: "Kennedy Space Center", point: [-81.3, 27.65], color: 0x87c8d1, description: "RestGro provides commercial equipment and delivery coordination for Florida foodservice businesses." },
];

export const headquarters: [number, number] = [-83.7891, 31.1799];
export const deliveryHref = "/services/delivery-service/";
