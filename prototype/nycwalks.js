// Source: MIT City Form Lab NYCWalks, NYC_pednetwork_estimates_counts_2018-2019.shp.
// Nearest polyline to each DOT point or approximate address pin, rounded distance in meters.
// Periods: weekday AM, midday, PM, then weekend AM, midday, PM.
const nycWalksMatches = {
 "15": {
  "segment": 2524,
  "distance": 10,
  "periods": [
   352.0,
   731.0,
   745.0,
   194.0,
   875.0,
   1057.0
  ]
 },
 "32": {
  "segment": 7010,
  "distance": 6,
  "periods": [
   422.0,
   713.0,
   809.0,
   184.0,
   981.0,
   966.0
  ]
 },
 "27": {
  "segment": 19516,
  "distance": 9,
  "periods": [
   542.0,
   1022.0,
   1097.0,
   321.0,
   875.0,
   1228.0
  ]
 },
 "20": {
  "segment": 19949,
  "distance": 27,
  "periods": [
   136.0,
   196.0,
   210.0,
   118.0,
   416.0,
   299.0
  ]
 },
 "12": {
  "segment": 28545,
  "distance": 11,
  "periods": [
   562.0,
   1114.0,
   1125.0,
   222.0,
   834.0,
   1021.0
  ]
 },
 "17": {
  "segment": 41388,
  "distance": 9,
  "periods": [
   451.0,
   402.0,
   732.0,
   191.0,
   632.0,
   978.0
  ]
 },
 "sun5205": {
  "segment": 43311,
  "distance": 16,
  "periods": [
   242.0,
   263.0,
   362.0,
   141.0,
   279.0,
   396.0
  ]
 },
 "9": {
  "segment": 43861,
  "distance": 8,
  "periods": [
   262.0,
   309.0,
   458.0,
   168.0,
   615.0,
   527.0
  ]
 },
 "21": {
  "segment": 48594,
  "distance": 11,
  "periods": [
   193.0,
   414.0,
   313.0,
   167.0,
   771.0,
   515.0
  ]
 },
 "16": {
  "segment": 48416,
  "distance": 9,
  "periods": [
   540.0,
   859.0,
   1026.0,
   244.0,
   944.0,
   1033.0
  ]
 },
 "11": {
  "segment": 65363,
  "distance": 9,
  "periods": [
   818.0,
   895.0,
   1159.0,
   312.0,
   985.0,
   1242.0
  ]
 },
 "31": {
  "segment": 68022,
  "distance": 8,
  "periods": [
   186.0,
   337.0,
   279.0,
   186.0,
   573.0,
   235.0
  ]
 },
 "19": {
  "segment": 72800,
  "distance": 10,
  "periods": [
   291.0,
   350.0,
   357.0,
   86.0,
   244.0,
   145.0
  ]
 },
 "33": {
  "segment": 76979,
  "distance": 7,
  "periods": [
   132.0,
   211.0,
   129.0,
   134.0,
   354.0,
   245.0
  ]
 },
 "10": {
  "segment": 77911,
  "distance": 8,
  "periods": [
   290.0,
   272.0,
   435.0,
   211.0,
   505.0,
   249.0
  ]
 },
 "22": {
  "segment": 82654,
  "distance": 10,
  "periods": [
   187.0,
   311.0,
   341.0,
   150.0,
   589.0,
   488.0
  ]
 },
 "13": {
  "segment": 95116,
  "distance": 11,
  "periods": [
   232.0,
   555.0,
   435.0,
   171.0,
   859.0,
   618.0
  ]
 },
 "18": {
  "segment": 95780,
  "distance": 8,
  "periods": [
   270.0,
   443.0,
   455.0,
   146.0,
   570.0,
   532.0
  ]
 },
 "23": {
  "segment": 99119,
  "distance": 7,
  "periods": [
   945.0,
   943.0,
   1373.0,
   366.0,
   1044.0,
   1402.0
  ]
 },
 "26": {
  "segment": 100357,
  "distance": 10,
  "periods": [
   1298.0,
   1241.0,
   1340.0,
   311.0,
   976.0,
   1188.0
  ]
 },
 "29": {
  "segment": 100663,
  "distance": 9,
  "periods": [
   186.0,
   317.0,
   234.0,
   163.0,
   586.0,
   225.0
  ]
 },
 "28": {
  "segment": 102936,
  "distance": 6,
  "periods": [
   1009.0,
   1033.0,
   1144.0,
   232.0,
   721.0,
   832.0
  ]
 },
 "30": {
  "segment": 113559,
  "distance": 12,
  "periods": [
   107.0,
   204.0,
   193.0,
   130.0,
   253.0,
   280.0
  ]
 },
 "34": {
  "segment": 113932,
  "distance": 8,
  "periods": [
   645.0,
   871.0,
   776.0,
   225.0,
   992.0,
   1055.0
  ]
 },
 "24": {
  "segment": 114777,
  "distance": 9,
  "periods": [
   250.0,
   465.0,
   536.0,
   231.0,
   934.0,
   761.0
  ]
 },
 "25": {
  "segment": 125518,
  "distance": 9,
  "periods": [
   202.0,
   483.0,
   431.0,
   228.0,
   930.0,
   900.0
  ]
 },
 "14": {
  "segment": 134254,
  "distance": 7,
  "periods": [
   390.0,
   788.0,
   808.0,
   183.0,
   983.0,
   1088.0
  ]
 }
};
