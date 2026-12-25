/* Context: everything that stands up in the slice and is not the terminal, a jet bridge, an aircraft, a ground
   vehicle or an airfield light or sign. Landside buildings, the elevated roadways, apron floodlight masts, blast
   fences and the airfield fence, trees, parked cars, road furniture, the windsock and the glide slope shelter.

   Positions and sizes are measured on ref/aerial.jpg with the scripts in tools-context/ (crop.js draws a meter
   grid over a crop; find-shadows.js finds pole shadows; find-trees.js and bake-cars.js write the two lists below).
   Heights come from shadow lengths in that photograph. The sun in it stood 45 to 46 degrees high, worked out from
   the taxiing 737 (wingtip and stabilizer shadows offset by their own height), so a shadow is as long as the thing
   is tall, and it points north, 6 degrees toward the west. */
(function () {
  const AUS = (window.AUS = window.AUS || {});
  AUS.pieces = AUS.pieces || {};

  /* Baked from the photograph. TREES: [x, z, crown radius]. CARS: [x, z, heading clockwise from north, r, g, b, long]. */
  const TREES = [[-4.2,-364.3,8.1],[12.8,-262.3,7.6],[8.9,-359.9,7.4],[43.2,-304.9,7.2],[-143.1,-202.7,6.5],[82.2,-234.6,6.3],[38.6,-220.9,6.1],[-236.8,-138.9,5.8],[112.7,-227.3,5.6],[-221.5,-149.4,5.2],[-107.5,-374.2,5.2],[-223.8,-256.8,5.2],[128.7,-251.1,5.2],[-267.5,-204.3,4.9],[97.4,-271.4,4.8],[-257.7,-227.9,4.8],[-155.5,-217.2,4.8],[-32.4,-337.2,4.8],[-26.2,-351.8,4.7],[103.4,-240.5,4.6],[83.8,-322.2,4.6],[-104.6,-212.8,4.6],[-286.3,-107.9,4.6],[-83.2,-334.6,4.6],[-74.2,-338.9,4.5],[-101.3,-332,4.5],[138.5,-271.8,4.5],[-221.8,-214.5,4.5],[-71.9,-285.5,4.3],[41.9,-227.4,4.3],[-162.9,-214.3,4.3],[-270.3,-183.4,4.3],[-262.8,-158,4.3],[-47.9,-280.6,4.3],[-50.4,-383.1,4.2],[33.2,-299.3,4.1],[136.4,-297.8,4.1],[-8.4,-212.7,4.1],[-219.5,-107.6,4.1],[100,-323.2,4],[-114.2,-291.3,4],[132.5,-321.4,3.9],[116,-325,3.8],[80.7,-303.4,3.8],[-127.6,-302.3,3.8],[-90.7,-261.2,3.8],[127.4,-244,3.8],[-263.8,-227.6,3.8],[-218.7,-260.7,3.7],[35.2,-322.6,3.6],[139.8,-289.5,3.6],[-140.5,-209.8,3.6],[-27.7,-346,3.5],[-100.5,-295.9,3.5],[95.4,-232.4,3.5],[23.1,-222.9,3.5],[-212.8,-155,3.5],[90.2,-211.8,3.4],[-242.7,-125,3.4],[-114.9,-315.7,3.4],[-244.8,-156.6,3.4],[-265.7,-191.5,3.3],[-73.7,-376.3,3.3],[-146.4,-370.9,3.3],[48.1,-322.8,3.3],[93.8,-292.8,3.2],[-126,-289.7,3.2],[-70.3,-247.8,3.2],[-210.7,-201.3,3.2],[-118.8,-225.7,3.2],[-237.3,-223.6,3.2],[89.9,-240.1,3.1],[-108.5,-292,3],[-33.9,-292,3],[-225.1,-154.7,3],[-67.7,-348,3],[-96.9,-213.6,3],[-137.4,-376.5,2.9],[77.8,-362.4,2.9],[-102,-361.6,2.9],[-212.8,-262.6,2.9],[81.4,-245.4,2.9],[136.4,-220.5,2.9],[-209.4,-159.3,2.9],[-265.7,-139.8,2.9],[-230.6,-136.7,2.9],[-249.7,-87.4,2.9],[-209.4,-214.8,2.8],[-178.4,-196.3,2.8],[-249.4,-164.2,2.8],[-92.2,-345.1,2.7],[99.8,-233.8,2.7],[129.2,-344.9,2.7],[135.4,-225.6,2.7],[-288.9,-118.4,2.6],[34.7,-363.9,2.6],[16.9,-361.8,2.6],[-23.1,-357.9,2.6],[23.6,-343.6,2.6],[-108.8,-301.2,2.6],[18.7,-265.9,2.6],[-102.8,-249.2,2.6],[100,-245.6,2.6],[25.4,-239.7,2.6],[142.6,-234.9,2.6],[113.7,-233.1,2.6],[-9.9,-218.9,2.6],[-136.6,-212.8,2.6],[24.7,-211.2,2.6],[-132.8,-209.4,2.6],[-262,-152.6,2.6],[-265.1,-119.2,2.6],[-277.3,-113.6,2.6],[-281.1,-107.4,2.6],[-245.8,-89.7,2.6],[-189,-198.9,2.6],[-303.3,-107.4,2.6],[-270.3,-145.7,2.5],[-57.9,-359.5,2.5],[113.7,-293.9,2.5],[-47.3,-361.3,2.4],[-262.8,-122.5,2.4],[-258.4,-122.3,2.4],[138.2,-383.4,2.3],[-110.6,-378.2,2.3],[-128.9,-366.6,2.3],[44.5,-365.1,2.3],[124,-361.8,2.3],[41.9,-360,2.3],[-31.9,-342,2.3],[132.8,-326,2.3],[-152.6,-306.8,2.3],[-90.9,-282.1,2.3],[-205.8,-266.9,2.3],[-5.8,-266.7,2.3],[136.9,-265.9,2.3],[5.6,-265.4,2.3],[4.8,-259.2,2.3],[134.3,-258.2,2.3],[-71.9,-244.1,2.3],[109,-239.7,2.3],[145.2,-238.7,2.3],[-247.6,-219.7,2.3],[16.7,-211.4,2.3],[-4,-210.7,2.3],[12.8,-210.7,2.3],[-194.2,-206.3,2.3],[-174.8,-195.8,2.3],[-143.9,-195.8,2.3],[-264.9,-181.6,2.3],[-244.2,-160.5,2.3],[-225.4,-104,2.3],[-76,-331.4,2.3],[-266.9,-110.2,2.2],[132.8,-344.3,2.1],[-254.8,-140.5,2.1],[-279.1,-110.4,2.1],[147.5,-243,2.1],[-203.5,-209.1,2.1],[-220.8,-348.6,2],[-49.7,-308.5,2],[-176.4,-210.9,2],[-229,-101.4,2],[-231.3,-99.3,2],[-10.4,-394.4,2],[139,-380.2,2],[138.7,-377.1,2],[-6.3,-370.5,2],[-103.6,-370.2,2],[103.9,-364.6,2],[60.5,-362.8,2],[-88.1,-354.5,2],[-224.4,-352.7,2],[-4,-352.5,2],[6.3,-352.5,2],[10,-352.2,2],[23.9,-339.9,2],[88.4,-324.2,2],[30.9,-322.9,2],[-69.8,-309,2],[-51.5,-306.2,2],[132.3,-300.6,2],[140.8,-275.6,2],[139,-263.6,2],[-230.8,-255.6,2],[65.9,-240.7,2],[140.8,-231.9,2],[-89.9,-230.7,2],[-252.5,-227.1,2],[24.9,-226.6,2],[-95.1,-216.8,2],[19.2,-214,2],[-271.3,-207.5,2],[-266.4,-187.5,2],[-195.5,-176.4,2],[-255.8,-162,2],[-262.6,-141.7,2],[-247.6,-127.4,2],[-289.4,-115,2],[-289.4,-111.9,2],[-215.3,-108.9,2],[137.4,-228.3,2],[-61,-294.4,1.9],[-260.2,-243.5,1.9],[-129.9,-211.6,1.9],[-264.9,-209.6,1.9]]; //@trees
  const CARS = [[42.8,-403.5,0,56,60,75,0],[40,-403.5,0,98,111,139,0],[25,-403.5,0,78,78,85,0],[37.3,-403.5,0,84,85,99,0],[55.5,-403.5,0,172,184,197,0],[31.7,-403.5,0,82,88,92,0],[50,-403.5,0,180,177,176,0],[52.8,-403.5,0,111,110,115,0],[47.2,-403.5,0,196,192,189,0],[27.8,-403.5,0,110,109,113,0],[72.2,-403.5,0,39,40,46,0],[104.9,-403.5,0,68,53,58,0],[113.5,-403.5,0,71,57,62,0],[80.2,-403.5,0,37,40,48,0],[83,-403.5,0,40,45,49,0],[116.1,-403.5,0,77,90,111,0],[94,-403.5,0,57,67,73,0],[77.7,-403.5,0,80,83,94,0],[102.1,-403.5,0,110,114,121,0],[99.5,-403.5,0,74,78,88,0],[107.8,-403.5,0,50,48,51,0],[69.6,-403.5,0,229,234,237,0],[96.8,-403.5,0,45,47,55,0],[119,-403.5,0,114,117,122,0],[74.9,-403.5,0,96,99,103,0],[85.7,-403.5,0,211,222,224,0],[110.6,-403.5,0,213,215,225,0],[88.7,-403.5,0,217,217,224,0],[91.3,-403.5,0,219,193,191,0],[37.3,-389.1,0,52,51,58,0],[42.8,-389.1,0,87,95,108,0],[57.3,-389.1,0,103,90,86,0],[31.9,-389.1,0,61,43,49,0],[34.5,-389.1,0,40,45,55,0],[29.4,-389.1,0,65,72,97,0],[40,-389.1,0,110,118,128,0],[51.2,-389.1,0,65,47,49,0],[53.9,-389.1,0,213,214,217,0],[48.4,-389.1,0,227,223,220,0],[23.6,-389.1,0,87,93,100,0],[26.4,-389.1,0,27,29,37,0],[45.6,-389.1,0,120,128,142,0],[26.4,-383.3,0,32,34,41,0],[45.6,-383.3,0,47,43,44,0],[56.9,-383.3,0,50,50,60,0],[29.4,-383.3,0,63,68,79,0],[37.7,-383.3,0,45,41,46,0],[54.1,-383.3,0,95,88,89,0],[40.2,-383.3,0,42,44,52,0],[31.9,-383.3,0,111,123,130,0],[51.2,-383.3,0,114,120,123,0],[42.8,-383.3,0,231,231,236,0],[34.7,-383.3,0,216,219,223,0],[48.4,-383.3,0,123,124,122,0],[77.8,-389.1,0,63,63,69,0],[80.5,-389.1,0,33,36,43,0],[83.5,-389.1,0,28,30,39,0],[88.9,-389.1,0,36,37,44,0],[86.4,-389.1,0,56,56,58,0],[91.6,-389.1,0,92,94,95,0],[99.8,-389.1,0,104,114,121,0],[102.5,-389.1,0,49,53,56,0],[110.6,-389.1,0,66,73,78,0],[113.3,-389.1,0,81,81,87,0],[74.7,-389.1,0,86,85,99,0],[72.2,-389.1,0,222,228,231,0],[96.9,-389.1,0,217,225,233,0],[105.2,-389.1,0,179,184,183,0],[94.3,-389.1,0,202,204,206,0],[118.6,-389.1,0,213,219,223,0],[75.3,-383.3,0,54,57,62,0],[89.1,-383.3,0,41,43,55,0],[83.3,-383.3,0,64,60,71,0],[91.8,-383.3,0,48,50,60,0],[80.7,-383.3,0,67,71,75,0],[78.2,-383.3,0,56,54,59,0],[99.8,-383.3,0,69,71,77,0],[102.5,-383.3,0,99,82,81,0],[86.4,-383.3,0,226,226,233,0],[94.5,-383.3,0,113,115,113,0],[105.2,-383.3,0,211,219,225,0],[107.9,-383.3,0,44,44,46,0],[115.9,-383.3,0,99,93,90,0],[97.1,-383.3,0,210,216,228,0],[119.7,-383.3,0,242,241,247,0],[110.6,-383.3,0,115,88,87,0],[113.3,-383.3,0,220,221,221,0],[57.8,-370.6,0,106,105,100,0],[55.1,-370.6,0,40,34,33,0],[52.3,-370.6,0,39,28,30,0],[49.8,-370.6,0,210,204,203,0],[123.6,-371.4,0,35,34,39,0],[115.4,-371.4,0,49,51,61,0],[90.3,-371.4,0,213,218,224,0],[120.7,-371.4,0,36,36,39,0],[106.4,-371.4,0,39,40,42,0],[110.1,-371.4,0,56,55,56,0],[126,-371.4,0,90,97,110,0],[98.5,-371.4,0,210,216,222,0],[93,-371.4,0,215,220,228,0],[95.8,-371.4,0,202,205,207,0],[101.1,-371.4,0,128,130,135,0],[103.8,-371.4,0,103,111,104,0],[128.9,-371.4,0,137,135,131,0],[87.7,-371.4,0,57,61,69,0],[85,-371.4,0,127,133,136,0],[112.8,-371.4,0,138,136,135,0],[118.1,-371.4,0,56,55,64,0],[133.2,-390,90,40,43,51,0],[133.2,-397.2,90,225,229,233,0],[133.2,-386.9,90,56,61,69,0],[133.2,-400.9,90,55,56,59,0],[133.2,-378.9,90,104,111,118,0],[133.2,-406.4,90,33,35,40,0],[133.2,-392.6,90,216,219,220,0],[133.2,-376,90,43,43,46,0],[133.2,-403.7,90,202,205,210,0],[133.2,-382.3,90,65,73,83,0],[11.8,-391.2,90,49,50,51,0],[11.8,-385.4,90,214,192,169,0],[11.8,-394.6,90,86,88,89,0],[101.4,-320.3,0,85,84,66,0],[111.5,-320.3,0,199,170,145,0],[116.7,-320.3,0,84,84,71,0],[98,-320.3,0,78,80,64,0],[105.9,-320.3,0,28,26,26,0],[122.2,-320.3,0,66,69,72,0],[95.4,-320.3,0,118,115,116,0],[108.5,-320.3,0,195,200,210,0],[125,-320.3,0,233,235,230,0],[54,-309.5,0,48,48,56,0],[57.1,-309.5,0,220,224,220,0],[63.7,-309.5,0,219,222,226,0],[59.4,-309.5,0,226,230,231,0],[86.8,-304.2,0,206,205,215,0],[89.5,-304.2,0,133,116,99,0],[95.7,-304.2,0,228,230,234,0],[92.3,-304.2,0,219,221,227,0],[101.6,-273.9,90,124,79,73,0],[101.6,-280,90,49,50,49,0],[101.6,-295.1,90,41,41,44,0],[101.6,-269.8,90,73,72,71,0],[101.6,-289.8,90,170,145,123,0],[101.6,-298.2,90,74,71,79,0],[101.6,-292.1,90,119,95,80,0],[101.6,-284.1,90,170,144,121,0],[101.6,-277.8,90,133,123,117,0],[113.6,-302.9,90,68,68,69,0],[113.6,-300.5,90,56,49,51,0],[113.6,-297.2,90,44,45,46,0],[113.6,-294.4,90,60,61,51,0],[113.6,-291.7,90,87,86,66,0],[113.6,-305.2,90,52,46,50,0],[113.6,-282.9,90,97,89,93,0],[113.6,-271.9,90,201,177,151,0],[113.6,-286.2,90,193,178,155,0],[113.6,-274.4,90,188,166,144,0],[113.6,-278.8,90,120,114,100,0],[119.2,-294.6,90,52,53,51,0],[119.2,-297.2,90,87,89,90,0],[119.2,-302.5,90,66,62,60,0],[119.2,-285.8,90,64,55,63,0],[119.2,-299.5,90,44,44,49,0],[119.2,-306,90,79,71,67,0],[119.2,-289.3,90,100,95,72,0],[119.2,-280.5,90,48,49,44,0],[119.2,-283.3,90,85,71,72,0],[119.2,-271.7,90,184,156,125,0],[119.2,-291.7,90,103,98,75,0],[119.2,-274.4,90,153,127,100,0],[34.2,-313.4,90,84,85,90,0],[33.6,-316.8,90,46,41,47,0],[131.6,-314.4,90,190,163,139,0],[131.8,-311.4,90,203,184,164,0],[132.2,-291,90,192,175,154,0],[132.2,-280.6,0,200,180,158,0],[59.8,-322.6,60,28,29,32,0],[122.2,-273.3,50,41,38,35,0],[127.4,-279.7,5,198,179,156,0],[125.2,-269.1,50,74,46,42,0],[119.6,-263.2,55,72,75,69,0],[105.6,-250.4,75,71,73,69,0],[18,-378.6,150,118,125,130,0],[58.1,-239.4,0,235,234,232,1],[-27.2,-307.5,-20,80,79,87,1],[-24.6,-309.2,-20,103,106,118,0],[-23.4,-310.4,-20,150,140,131,0],[-22.1,-312.4,-20,70,71,73,0],[-17.8,-313.8,-20,161,151,143,0],[-14.2,-322.7,-18,124,90,79,0],[-11.4,-305.6,60,66,64,75,0],[-10.2,-303,60,72,75,89,0],[-10.8,-299,65,49,48,56,0],[-11.5,-295,60,61,70,72,0],[-7.2,-313.6,60,147,138,131,0],[-6.8,-310.4,60,158,148,140,0],[-6.4,-306.8,60,192,180,170,0],[-5.6,-305,60,189,169,168,0],[-6.2,-301.4,60,168,157,148,0],[-6.8,-298.4,60,42,43,47,0],[-5.2,-297.4,60,174,164,152,0],[-6.6,-294.2,60,162,153,144,0],[-6.2,-291,60,43,42,45,0],[3.2,-308.8,70,70,68,72,0],[0.8,-303.5,70,34,28,32,0],[2.8,-297.4,80,56,57,59,0],[2.4,-296,80,53,65,65,0],[1.8,-292.6,80,125,96,88,0],[2,-284.8,80,56,54,57,1],[1.2,-277.2,60,27,30,38,0],[-12.2,-282,35,31,32,44,0],[-11,-281.6,35,31,35,45,0],[-25,-294,40,156,148,143,0],[14.2,-336.8,0,69,72,76,1],[-250.2,-213.8,-5,70,68,73,0],[-246.4,-212.4,0,199,194,200,0],[-243.4,-213,4,97,93,97,0],[-240,-214.2,6,53,57,54,0],[-237.4,-213.4,10,220,223,230,0],[-232.4,-210.8,20,138,137,137,0],[-228.6,-210.6,25,99,96,95,0],[-225.8,-208,25,102,99,98,0],[-223,-207.8,30,104,103,106,0],[-220.4,-204.8,35,51,55,62,0],[-217.6,-204.4,35,234,234,235,0],[-253.8,-207.8,90,40,42,44,1],[-254.4,-202.6,90,201,199,204,0],[-254.4,-201,90,78,88,95,0],[-255,-199,80,56,50,54,0],[-252.8,-193.8,10,54,52,55,0],[-253.2,-186,5,220,222,229,0],[-250,-185.8,15,51,49,49,0],[-243.6,-201.4,25,82,73,77,0],[-240.4,-200.4,25,94,45,49,0],[-236.8,-200.2,25,126,133,140,0],[-234.4,-198.4,25,194,187,201,0],[-231.8,-196.4,30,75,63,64,0],[-229,-196.2,30,71,72,76,0],[-244,-195.2,160,108,103,104,0],[-226.6,-192.4,30,42,41,45,0],[-224.2,-191.4,35,201,204,207,0],[-222,-189.4,35,109,57,48,0],[-218.8,-185.8,128,40,38,49,0],[-219,-184,128,240,245,251,1],[-222.8,-180.4,128,36,37,39,0],[-224.4,-179.4,128,100,85,69,0],[-226.4,-175.8,128,51,49,53,0],[-228,-175,128,37,37,40,0],[-230,-173.4,128,81,73,64,0],[-231.6,-170.8,128,46,46,50,0],[-233.2,-168,128,100,95,96,0],[-207.2,-179.4,128,65,63,67,0],[-208.6,-176.2,128,50,49,47,0],[-210,-175,128,36,46,55,0],[-212.2,-172,128,131,121,124,1],[-213,-168.6,128,71,64,66,0],[-215.6,-167.4,128,115,106,107,0],[-222.8,-162.8,128,68,63,58,0],[-224,-161.4,128,158,141,136,0],[-226.4,-157.8,128,102,92,76,0],[-207.8,-192.4,100,87,94,101,0],[-202.6,-190.6,100,42,44,45,0],[-194.8,-188.6,95,143,138,139,0],[-201.6,-184,90,34,34,37,1],[-257.6,-361.4,0,213,216,220,0],[-260.2,-341,0,41,42,48,0],[-260.2,-335.6,0,146,155,166,0],[-260,-330,0,37,39,43,0],[-260,-327,0,55,59,67,0],[-252.4,-342.8,0,29,31,40,0],[-252.4,-339.2,0,52,59,67,0],[-252.2,-331.8,0,36,36,46,0],[-252.2,-327.6,0,50,56,66,0],[-252.2,-322.8,0,56,56,64,0],[-252,-318.8,0,97,110,124,0],[-252,-312.4,0,34,37,41,0],[-265,-311.4,0,217,220,227,0],[-259.4,-310,0,51,52,58,0],[-264.8,-300.6,0,48,47,57,0],[-264.8,-295.4,0,50,50,56,0],[-264.8,-291.4,0,62,62,74,0],[-264.6,-285.2,0,214,218,222,0],[-264.4,-279.6,0,63,63,71,0],[-264.2,-274.2,0,59,60,64,0],[-264.2,-269.8,0,81,81,88,0],[-258.6,-274.8,0,210,211,216,0],[-258.4,-268.4,0,41,39,44,0],[-242.4,-281,0,43,44,49,0],[-242,-269.8,0,49,49,52,0],[-203,-356.4,0,82,83,90,0],[-202.8,-348.2,0,208,208,212,0],[-210.2,-319.6,0,199,198,211,0],[-210,-316.6,0,223,223,229,0],[-209.8,-309.4,0,231,233,239,0],[-209.8,-303.8,0,233,233,235,0],[-209.6,-301,0,52,51,56,0],[-209.4,-294.6,0,65,69,73,0],[-209.4,-289.4,0,69,71,76,0],[-209.2,-284.2,0,39,40,49,0],[-192.4,-277.8,90,47,47,56,0],[-185.4,-278.6,90,33,34,41,0],[-188.8,-371.6,90,221,224,225,1],[-147.6,-358.6,90,49,49,53,0],[-139.8,-356,0,41,35,33,0],[-123.4,-371.4,-32,81,83,112,0],[-120.4,-366.4,-32,66,60,68,0],[-118.6,-363.6,-32,72,71,78,0],[-149,-304.8,0,85,87,86,1],[-133,-288,90,61,63,60,0],[-132.8,-280.2,90,48,49,53,0],[-51.2,-226,40,66,65,71,0],[-42.8,-221.6,40,95,92,86,0],[-16.6,-221.4,90,41,40,42,1],[-35.8,-243,50,207,191,174,0],[-48.8,-208.4,10,125,117,108,0],[-298,-208.8,90,117,114,109,0],[-298.2,-191,90,116,114,106,0],[-281.2,-197.8,90,45,43,42,0],[-281,-185.6,90,76,75,73,0],[-297.8,-161.8,90,122,119,110,0],[-289.8,-157.4,90,188,181,171,0],[-300.8,-148.8,90,134,126,110,0]]; //@cars

  // Both departures carriageways use one continuous slab. Follow the
  // mapped Presidential Boulevard approaches, the curb under the canopies
  // and the traced outbound ramp, across the x = -300 scene boundary.
  const departures = [
    [-713.7,-189.2], [-672.2,-137.6], [-638.4,-98.2], [-628,-88.6], [-616,-81.1],
    [-603,-75.8], [-589,-72.9], [-574,-72], [-533,-72.7], [-325,-77.3], [-294,-78.6],
    [-269,-83], [-247,-93.5], [-232,-105], [-215,-120], [-197.2,-136.3],
    [-169.4,-171.6]
  ];
  // The garage exit continues north past the edge of the aerial image.
  const flyover = [
    [-231,-384], [-214,-384.2], [-150,-385], [-117.4,-384.7], [-103.8,-380.8],
    [-95.5,-376.2], [-88.6,-370.9], [-79.8,-366.3], [-68.2,-362.8], [-57.6,-362.7],
    [-15.8,-373], [-4.1,-379.5], [4,-388.5], [9.6,-396.9], [13.7,-409.3],
    [13.2,-420.4], [-1.6,-532.8]
  ];
  function roadProfile(kit, garage) {
    const pts = kit.resample(kit.fillet(garage ? flyover : departures, 14, 2), 3);
    const length = kit.length(pts);
    // Leave the upper sidewalk level with the terminal's 6 m door sills.
    const height = garage ? 9 : 5.85;
    const ramp = d => {
      const t = Math.min(1, Math.max(0, d / (garage ? 143 : 120)));
      return t*t*(3-2*t);
    };
    const widths = [], tops = [];
    let s = 0;
    pts.forEach((p,i) => {
      if (i) s += kit.dist(pts[i-1],p);
      const rise = garage ? ramp(length-s) : Math.min(ramp(s),ramp(length-s));
      tops.push(0.015 + (height-0.015)*rise);
      widths.push(garage ? 5.5 + 3.7 * Math.min(1,(length-s)/40) : 8.3 + 10.7 * Math.min(1,s/105,(length-s)/95));
    });
    // Raise the two zebra crossings flush with the sidewalk. The same
    // samples drive the pavement, painted markings and vehicle suspension.
    if(!garage) for(const i of parking.crossings)for(let j=i-1;j<=i+1;j++)tops[j]=6;
    // Preserve the surveyed support stations when the curved exit
    // replaces the straight stub that used to run into the drum.
    const lead = garage ? kit.length(pts.slice(0,7)) : 0;
    if (garage) {
      for (const list of [pts,widths,tops]) list.splice(0,6);
      for (let i=0;i<7;i++) widths[i]=6+3.2*i/7;
    }
    return {pts,widths,tops,lead};
  }

  // A single centreline drives the slab, markings, guardrails and traffic.
  // The footprint and deck height are traced. The turns and grades are
  // inferred between the upper parking floor and the outbound flyover.
  function rentalSpiral(u,exit=roadProfile(u,true)) {
    const hx=-242.75, hz=-383.75, radius=10, steps=64;
    const roof=parking.rental.level*parking.rental.floors+0.04;
    const pts=[], tops=[], widths=[];
    function add(x,z,y,w=6) {
      pts.push([x,z]); tops.push(y); widths.push(w);
    }
    // The approach starts inside the garage on the floor below the
    // roof. Both ends of the incline meet a flat circulation aisle.
    const approach=u.resample(u.fillet([[-256,-285],[-225.5,-285],[-225.5,-293]],8,1),1);
    for(const [x,z] of approach.slice(0,-1))add(x,z,roof-parking.rental.level);
    const well=pts.length;
    for(let i=0;i<=49;i++){
      const t=i/49;
      const rise=t<0.1 ? 5*t*t : t>0.9 ? 0.9-5*(1-t)**2 : t-0.05;
      add(-225.5,-293-i,roof-parking.rental.level*(1-rise/0.9),7.96);
    }
    const landing=pts.length-1;
    for(let i=1;i<=22;i++) add(-225.5,-342-i,roof,7.96-1.96*Math.min(1,i/16));
    const bend=pts.length-1;
    for(let i=1;i<=16;i++){
      const a=i*Math.PI/32;
      add(-235.25+9.75*Math.cos(a),-364-9.75*Math.sin(a),roof);
    }
    const entry=pts.length;
    const turns=2.5*steps;
    for(let i=0;i<=turns;i++){
      const a=Math.PI*(0.5+2*i/steps), t=i/turns;
      // Short grade transitions at both tangencies, uniform pitch between.
      const ease=t<0.05 ? t*t*10 : t>0.95 ? 0.95-10*(1-t)**2 : t-0.025;
      add(hx+radius*Math.cos(a),hz+radius*Math.sin(a),roof-(roof-exit.tops[0])*ease/0.95);
    }
    const bottom=pts.length-1;
    const [x,z]=exit.pts[0], [nx,nz]=exit.pts[1];
    for(let i=1;i<=30;i++){
      const t=(i-10)/20, f=1-t;
      const cubic=(a,b,c,d)=>f**3*a+3*t*f*f*b+3*t*t*f*c+t**3*d;
      // Leave a tangent for the fork, then ease into the elevated road.
      if(i<=10)add(hx+i,hz-radius,exit.tops[0]);
      else add(cubic(hx+10,hx+17,x-7,x),cubic(hz-radius,hz-radius,z-7*(nz-z)/(nx-x),z),exit.tops[0]);
    }
    // Identical end normals keep both slab edges flush at the join.
    pts[pts.length-2]=[x-1,z-(nz-z)/(nx-x)];
    // The outside lane leaves at the flyover. The inside lane continues
    // another two turns to the one-way exit at grade. Keep the fork level
    // until the two lanes clear each other, then ease into an 8% slope.
    const lower={pts:[],tops:[],widths:[],steps,end:2*steps};
    const push=(x,z,y)=>{lower.pts.push([x,z]);lower.tops.push(y);lower.widths.push(6);};
    for(let i=0;i<=lower.end;i++){
      const a=2*Math.PI*i/steps, d=Math.max(0,i-10), length=lower.end-10;
      const run=d<4 ? d*d/8 : d>length-4 ? length-4-(length-d)**2/8 : d-2;
      push(hx+radius*Math.sin(a),hz-radius*Math.cos(a),0.026+(tops[bottom]-0.026)*(1-run/(length-4)));
    }
    for(let i=1;i<=22;i++){
      const t=i/22;
      push(hx+21.45*t,hz-radius+1.95*smooth(t),0.026);
    }
    return {hx,hz,pts,widths,tops,well,landing,bend,entry,bottom,steps,lower};
  }
  // The north aisle is the through route to the spiral. The return
  // aisle comes back between two parking banks on the eastern roof.
  function rentalRoof(u){
    const north=-373.75;
    const line=u.fillet([[-207.5,north],[-207.5,-285],[-172.7,-285],
      [-172.7,north],[-235.25,north]],11,1);
    return u.resample(line,1);
  }
  // Use the mapped garage footprints and one-way road vertices. Elevations
  // between the curb, garage decks and street approaches are approximate.
  const parking={
    red:3.2, blue:3.7,
    // One footprint and level spacing across the former x=-300 seam.
    rental:{
      level:3.8, floors:5,
      outline:[[-425,-377],[-300,-375],[-254,-373.9],[-236,-367],[-216.5,-367],
        [-216.5,-377],[-155,-377],[-155,-277],[-201.5,-276.5],[-234,-259.5],[-425,-259]],
      well:[[-229.5,-342],[-221.5,-342],[-221.5,-293],[-229.5,-293]]
    },
    crossings:[94,130], // centre stations on the resampled departures deck
    blueWalks:[-562,-482],
    blueDoors:[-713.7,-655.4,-606,-556.8,-508.6,-461.6],
    drives:[1869,1870,398,1427,2722,755,235,294,1709,1685,1710,1686,1687,1688,229,1691,1692,1693,1694,1695,1696,1697,1698],
    lot:[[-259,-219],[-236,-219],[-213,-207],[-195,-197],[-193,-185],[-217,-154],[-227,-153],[-241,-164],[-238,-178],[-259,-182]],
  };
  function parkingPlan(u,roads){
    const redFront=x=>-111.4-(x+464.6)*0.0165;
    const redBack=x=>-224.8-(x+437.2)*0.016;
    const blueFront=x=>-247.6-(x+579.6)*0.019;
    const deck=roadProfile(u,false);
    const crossings=parking.crossings.map(i=>{
      const [x,z]=deck.pts[i];
      return {i,x,z,from:redFront(x)-0.5,to:z-9.45};
    });
    // Keep the pedestrian routes and garage thresholds open on each floor.
    function passage(key,[x,z],margin=0){
      if(keepClear.some(q=>q.key===key && x>q.l-margin && x<q.r+margin &&
        z>q.a-margin && z<q.b+margin))return true;
      const close=(a,b)=>Math.abs(a-b)<3.25+margin;
      if(key==='West')return (x> -230-margin && x< -221+margin && z< -279+margin) ||
        (x> -261-margin && x< -219+margin && close(z,-285)) ||
        (x> -227-margin && x< -207+margin && z< -358+margin) ||
        (x>-363-margin && x<-333+margin && close(z,-364)) || (x< -406+margin && close(z,-370.7)) ||
        (z< -351+margin && (close(x,-356) || close(x,-339)));
      if(key==='Red'){
        return (z<-211+margin && z>-224-margin && x<-317+margin) ||
          (x<-569+margin && close(z,-215)) ||
          (z<-206+margin && close(x,-318.3)) ||
          crossings.some(c=>close(c.x,x)) || parking.blueWalks.some(a=>close(a,x));
      }
      return key==='Blue' && ((z<-338+margin && (parking.blueDoors.some(a=>close(a,x)) || close(-503.9,x))) ||
        (z>-272-margin && parking.blueWalks.some(a=>close(a,x))));
    }
    const paths=[];
    function drive(name,parts,rise=()=>0,half=3.15){
      const full=parts.flatMap(id=>typeof id==='number'?roads[id].p:[id]);
      const pts=u.resample(u.fillet(full.filter((p,i)=>!i || u.dist(p,full[i-1])>0.05),5,1),1.5)
        .filter((p,i,arr)=>!i||u.dist(p,arr[i-1])>0.01);
      const length=u.length(pts);
      let d=0;
      const tops=pts.map((p,i)=>{
        if(i) d+=u.dist(pts[i-1],p);
        return (name.endsWith('aisle')?0.033:0.038)+rise(d,length,p);
      });
      paths.push({name,pts,tops,half});
    }
    const {red,blue}=parking;
    // The mapped fork and merge share a single node with the lower road.
    // Pick up the outside lane at the diverge and follow the slip road
    // into the left edge of the outbound carriageway.
    const fork=u.offset(roads[398].p,5.4);

    drive('Red entry',[fork[0],fork[1],[-722,-232],roads[398].p.at(-1),1427,2722],(d,L)=>red*smooth((d-L+41)/41));
    drive('Red aisle',[755],()=>red);
    drive('Red exit',[235,...AUS.roads.path(roads[294],roads)],d=>red*(1-smooth((d-4)/53)));
    const outbound=paths.at(-1);
    outbound.flat=outbound.pts.findIndex(p=>p[0]>=-180);
    drive('Blue entry',[roads[1542].p.at(-2),1709,1685,1710,[-461.6,-344]]);
    drive('Blue exit',[[-503.9,-345],1686,1687,...roads[1688].p.slice(3),229],
      (d,L)=>blue*smooth((L-d-111)/55));
    // The short raised rental return reaches the west wall above grade.
    drive('Rental return',[roads[1244].p[0],[-466,-377.7],[-450,-376],[-435,-370.7],
      [-425,-370.7],[-411,-370.7]],d=>3.8*smooth((d-8)/83),2.6);
    for(const id of [1694,1695,1696,1697,1698])drive('Entry aisle',[id,[roads[id].p.at(-1)[0],-344]],undefined,2.8);
    for(const id of [1688,1691,1692,1693]){
      const [x,z]=roads[id].p[0];
      drive('Exit aisle',[[x,-344],[x,z],...(id===1688?roads[id].p.slice(1,3):roads[id].p.slice(1))],()=>blue,2.8);
    }
    // Clip the elevated side walls at the building edge. Insert the
    // threshold into the path so both sides finish at the portal.
    for(const path of paths){
      const {name,pts,tops}=path;
      const blueDoor=name.startsWith('Blue') || name==='Entry aisle' || name==='Exit aisle';
      const side=([x,z])=>name==='Rental return'?x+425:
        blueDoor?
          z+354+(x+713.7)*0.021:name==='Red aisle'?1:-1;
      for(let i=1;i<pts.length;i++){
        const a=side(pts[i-1]),b=side(pts[i]);
        if(a*b>=0)continue;
        const f=a/(a-b);
        if(f<0.01||f>0.99)continue;
        pts.splice(i,0,pts[i-1].map((v,j)=>v+f*(pts[i][j]-v)));
        tops.splice(i,0,tops[i-1]+f*(tops[i]-tops[i-1]));
        i++;
      }
      path.onDeck=pts.map((p,i)=>i>0 && side(p)+side(pts[i-1])>0);
    }
    // Shared by the deck openings, floor markings, vehicle routes and
    // column exclusions. Each incline ends level with its next aisle.
    const ramps={
      West:{x:-350,z:-318,half:2.6,top:parking.rental.floors*parking.rental.level},
      Blue:{x:-515,z:-303,half:3.15,top:5*blue},
      Red:{x:-330,z:-168.5,half:2.6,top:2*red}
    };
    const interiors=[];
    function connector(key,name,sections,half=2.6){
      const pts=[],tops=[];
      for(const [level,points] of sections){
        const [a,b]=points;
        const end=points.length===2?b[2]:undefined;
        for(const p of u.resample(u.fillet(points,9,1),1.25)){
          if(pts.length && u.dist(p,pts.at(-1))<0.01)continue;
          const rise=end==null?0:(end-level)*u.dist(p,a)/u.dist(a,b);
          pts.push(p.slice(0,2));tops.push(level+rise+0.038);
        }
      }
      interiors.push({name,key,pts,tops,half,indoor:true});
    }
    const climb=(key,from,h)=>{
      const {x,z}=ramps[key];
      return [from,[[x,z],[x+38,z,from+h]]];
    };
    const level=parking.rental.level;
    const lap=[[-312,-318],[-298,-318],[-298,-298],[-364,-298],[-364,-318],[-350,-318]];
    connector('West','Rental circulation',[
      [level,[[-411,-370.7],[-394,-370.7],[-394,-318],[-350,-318]]],
      climb('West',level,level),[2*level,lap],
      climb('West',2*level,level),[3*level,lap],
      climb('West',3*level,level),
      [4*level,[[-312,-318],[-282,-318],[-282,-285],[-256,-285]]]
    ]);
    connector('Blue','Blue circulation',[
      [0,[[-461.6,-344],[-461.6,-326],[-529,-326],[-529,-303],[-515,-303]]],
      climb('Blue',0,blue),
      [blue,[[-477,-303],[-464,-303],[-464,-326],[-503.9,-326],[-503.9,-345]]]
    ],3.15);
    // Continue the stacked Blue inclines one storey at a time. The last
    // landing turns into the open centre of a parking aisle on the roof.
    const blueLap=[[-477,-303],[-463,-303],[-463,-281.2],[-531,-281.2],[-531,-303],[-515,-303]];
    for(let floor=1;floor<5;floor++){
      const y=floor*blue;
      connector('Blue','Blue upper deck '+floor,[
        [y,floor===1?blueLap.slice(2):blueLap],climb('Blue',y,blue)
      ],ramps.Blue.half);
    }
    connector('Blue','Blue roof',[[ramps.Blue.top,blueLap.slice(0,3).concat([[-497,-281.2]])]],ramps.Blue.half);
    connector('West','Rental roof',[
      [4*level,[[-364,-344],[-364,-318],[-350,-318]]],
      climb('West',4*level,level),
      [ramps.West.top,[[-312,-318],[-294.5,-318],[-294.5,-353]]]
    ],ramps.West.half);
    // The other Blue doors open onto the same two circulation aisles.
    for(const [y,end] of [[0,-529],[blue,-503.9]]){
      connector('Blue',y?'Blue exit collector':'Blue entry collector',[
        [y,[[-713.6,-344],[-713.6,-326],[end,-326]]]
      ]);
      for(const x of [-655.3,-605.8,-556.7,...(y?[]:[-508.6])])
        connector('Blue','Blue bay link',[[y,[[x,-344],[x,-326]]]]);
    }
    // Red already has a through lane. Open a side turn to the parking decks.
    connector('Red','Red parking link',[
      [red,[[-359,-220],[-345,-220],[-345,-168.5],[-330,-168.5]]],
      climb('Red',red,red),
      [2*red,[[-292,-168.5],[-283.3,-168.5],[-283.3,-148],[-318.1,-148],[-318.1,-130]]]
    ]);
    // A short list of bounding boxes keeps stall and pier checks cheap.
    const keepClear=interiors.flatMap(({key,pts,half})=>{
      const boxes=[];
      for(let i=0;i<pts.length-1;i+=8){
        const group=pts.slice(i,i+9),xs=group.map(p=>p[0]),zs=group.map(p=>p[1]);
        boxes.push({key,l:Math.min(...xs)-half,r:Math.max(...xs)+half,
          a:Math.min(...zs)-half,b:Math.max(...zs)+half});
      }
      return boxes;
    });
    // Two double-loaded banks flanking the mapped V-shaped aisle.
    const stalls=[];
    const row=(a,b,n,side)=>{
      const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),c=Math.cos(yaw),s=Math.sin(yaw);
      const at=(d,t)=>[a[0]+c*d-s*t*side,a[1]+s*d+c*t*side];
      for(let k=0;k<n;k++){
        const d=1.5+3*k;
        stalls.push({p:at(d,6.55),yaw,side,quad:[at(d-1.5,3.6),at(d+1.5,3.6),at(d+1.5,9.5),at(d-1.5,9.5)]});
      }
    };
    for(const sign of [-1,1]){
      row([-241,-208],[-215,-195],9,sign);
      row([-205,-188],[-225,-164],9,sign);
    }
    row([-249,-204],[-249,-188],6,1);
    return {paths,interiors,ramps,stalls,passage,crossings,redFront,redBack,blueFront};
  }
  // Bridge-tagged links on the public garage drives disappear from the
  // ground layer. Only join roads with a surface approach at both ends,
  // leaving elevated garage aisles and the dedicated flyover alone.
  function garageLinks(roads) {
    const service = roads.filter(r => r.kind === 'service' && !r.bridge && !r.layer);
    const connected = p => service.some(r => AUS.util.dist(p,r.p[0]) < 0.5 || AUS.util.dist(p,r.p.at(-1)) < 0.5);
    return roads.filter(r => r.bridge && r.kind === 'service'
      && r.p.every(([x,z]) => x > -800 && x < -200 && z > -400 && z < -180)
      && connected(r.p[0]) && connected(r.p.at(-1)));
  }
  // Use the same lane widths and directions as the ground and moving cars.
  // Stations are metres along the baked road, starting at its first point.
  function exitCars(roads) {
    const cars = [];
    for (const [index,station,offset,gray] of [
      [807,118,-1.775,28], [807,158,1.775,150], [1417,54,1.775,230],
      [1417,21,-1.775,218], [992,30,0,232], [983,132,0,40]
    ]) {
      const {p,dir} = AUS.util.at(AUS.roads.path(roads[index],roads),station);
      cars.push({index, station, offset, gray, x:p[0]+offset*dir[1], z:p[1]-offset*dir[0], ry:-Math.atan2(dir[1],dir[0])});
    }
    return cars;
  }
  // Ground-level Presidential Boulevard. Both lanes pass between the
  // paired columns through the two openings in the outside pier row.
  const lowerRoads=[1428,1402,1400,1743,1417];
  function arrivalProfile(kit,roads){
    const deck=roadProfile(kit,false), piers=[];
    let step=0;
    for(let i=1;i<deck.pts.length;i++){
      step+=kit.dist(deck.pts[i-1],deck.pts[i]);
      if(step<22 || deck.tops[i]<4.2) continue;
      // Keep the last median column upstream of the two merging roads.
      const x=deck.pts[i][0];
      piers.push(x> -258 && x< -253 ? i-3 : i); step=0;
    }
    const stops=piers.filter(i=>deck.pts[i][0]>-580 && deck.pts[i][0]<-290);
    const centre=[
      ...roads[1428].p,...roads[1402].p.slice(1),
      [-619,-102],[-607,-94],[-595,-82],[-583,-75],[-569,-72.3],
      ...deck.pts.filter(p=>p[0]>-566 && p[0]<-310),
      [-299,-79],[-284,-82],[-271,-86],[-258,-94],
      [-244,-112],[-228,-128],[-218,-139],...roads[1743].p,...AUS.roads.path(roads[1417],roads).slice(1)
    ];
    const pts=kit.resample(kit.fillet(centre,14,1),1.5);
    const offsets=kit.offset(pts,1);
    const xy=(i,off)=>pts[i].map((v,k)=>v+(offsets[i][k]-v)*off);
    // Last pickup bay. Beyond here the ground lanes curve away from the deck.
    const exitStart=deck.pts.findIndex(p=>p[0]>=-302);
    const edge=kit.offset(deck.pts,1);
    const curb=(i,off)=>deck.pts[i].map((v,j)=>v+(edge[i][j]-v)*off);
    // Close the far left pickup lane before the median support.
    const inset=x=>2.8*smooth((x+324)/22)*(1-smooth((x+302)/20));
    const first=deck.pts.findIndex(p=>p[0]>=-582);
    const pavement=deck.pts.slice(first,exitStart+1).map((_,j)=>curb(first+j,-deck.widths[first+j]/2));
    pavement.push(curb(exitStart,deck.widths[exitStart]/2-inset(deck.pts[exitStart][0])),
      [-323,-87],[-560,-85],[-592,-93],[-615,-103]);
    return {deck,piers,stops,pts,xy,exitStart,curb,inset,pavement};
  }

  // Shift the ramp supports inboard where the lower road passes close
  // to the fascia, keeping the existing cross beams continuous.
  function innerPier(x,width){
    // At the first three bents the service drive runs under the edge.
    return -width/2+(x< -624 ? 2.85 : -1);
  }
  function outerPier(x,width){
    if(x> -310 && x< -290) return 7.85;
    if(x>=-290 && x< -250) return 9.2;
    return width/2+(x< -638 ? -3.8 : x> -245 ? -5.4 : 0.8);
  }

  function arrivalTraffic(kit,roads,lane){
    const {pts,xy,deck,stops}=arrivalProfile(kit,roads);
    const width=x=>1.78+0.6*smooth((x+585)/28)*smooth((-289-x)/30);
    const points=(dir,pull=()=>0)=>pts.map(([x],i)=>[...xy(i,width(x)*dir-pull(i)),0.038]);
    const thru=lane(points(1),7.2,18);
    thru.arrival='through';
    const zones=[5,2,9,4,7,1,6,10,3,8];
    return [thru,...curbTraffic(lane,pull=>points(-1,pull),stops.map(i=>deck.pts[i][0]),zones,'arrival')];
  }

  // Approximate ticket-counter groups, west to east, fitted to the bays
  // between the columns of the four existing terminal canopies.
  const dropoffs=[
    {x:-528.05,edge:-63.3,names:['Alaska','Frontier','Allegiant']},
    {x:-500.25,edge:-63.3,names:['United']},
    {x:-467.5,edge:-64,names:['JetBlue','Lufthansa','Viva','Cayman Airways']},
    {x:-450.7,edge:-64,names:['American']},
    {x:-406.6,edge:-65.3,names:['Southwest']},
    {x:-389.7,edge:-65.3,names:['British Airways','Air Canada','KLM','WestJet']},
    {x:-357.3,edge:-66.8,names:['Delta']},
    {x:-329.6,edge:-66.8,names:['Aeromexico','Copa','Porter','Sun Country']}
  ];
  const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};

  // Each curb has a separate approach lane. Pairs pull up in sequence,
  // leaving room for luggage. Merge into the same lane after a short stop.
  function curbTraffic(lane,points,targets,zones,level){
    const speed=5.8, brake=3, wait=level==='arrival' ? 9 : 8;
    const base=points(()=>0), approach=lane(base,speed,1), result=[];
    const period=approach.length/speed+brake+wait;
    const stations=targets.map(x=>{
      const i=base.findIndex(p=>p[0]>=x);
      const t=(x-base[i-1][0])/(base[i][0]-base[i-1][0]);
      return approach.distances[i-1]*(1-t)+approach.distances[i]*t;
    });
    for(const [group,zone] of zones.entries()){
      for(const offset of [-6,6]){
        const stop=stations[zone]+offset;
        const path=points(i=>4.7*smooth(1-Math.abs(approach.distances[i]-stop)/29));
        const moving=lane(path,speed,1);
        // Measure the stop on the longer, curved path. Keep the total
        // time equal for all groups so they never catch the group ahead.
        const extra=moving.length-approach.length;
        const v=moving.length/(period-brake-wait);
        const goal=stop+extra/2, slow=goal/v-brake/2;
        const distance=t=>{
          const u=t-slow;
          if(u<0) return t*v;
          if(u<brake) return goal-v*(brake-u)**2/(2*brake);
          if(u<brake+wait) return goal;
          if(u<2*brake+wait) return goal+v*(u-brake-wait)**2/(2*brake);
          return v*(t-brake-wait);
        };
        Object.assign(moving,{[level]:level==='arrival'?'pickup':'dropoff',zone,period,distance,goal,
          start:((stations[zones[0]]+offset)/speed+brake/2+wait/2+group*period/zones.length)%period});
        result.push(moving);
      }
    }
    return result;
  }
  // Sample the actual road cross sections. Travel is measured along each lane
  // so both the wheels and pitch follow the changing height of the ramps.
  function lane(points, speed, count) {
    const distances = [0];
    for (let i=1; i<points.length; i++) distances.push(distances[i-1]+AUS.util.dist(points[i-1],points[i]));
    const length = distances.at(-1);
    function pose(d) {
      let lo=0, hi=distances.length-1;
      while (hi-lo>1) {
        const mid=(lo+hi)>>1;
        if (d<distances[mid]) hi=mid; else lo=mid;
      }
      const a=points[lo], b=points[hi], span=distances[hi]-distances[lo];
      const t=(d-distances[lo])/span, dx=b[0]-a[0], dz=b[1]-a[1], dy=b[2]-a[2];
      return [a[0]+dx*t,a[2]+dy*t,a[1]+dz*t,-Math.atan2(dz,dx),Math.atan2(dy,span)];
    }
    return {length, speed, count, pose, distances, points};
  }

  // Look across segment joins, including changes of grade. Steer the body
  // without cutting across a curb or moving the wheels off the ramp.
  function steerAlong(sample,length){
    return d=>{
      const p=sample(d), reach=Math.min(3.6,d,length-d);
      if(reach<0.01)return p;
      const a=sample(d-reach), b=sample(d+reach);
      const dx=b[0]-a[0], dz=b[2]-a[2];
      p[3]=-Math.atan2(dz,dx);
      p[4]=Math.atan2(b[1]-a[1],Math.hypot(dx,dz));
      return p;
    };
  }

  // Uninterrupted highway lanes use the same clock and pose interface as
  // garage journeys. Sampling a route here must match what is drawn.
  function highwayTrip(r){
    const road=AUS.steer.road(r.points,r.speed);
    const pose=d=>{
      const {x,z,yaw}=road.line.pose(d);
      const [,y,,,pitch]=r.pose(road.line.raw(d));
      return [x,y,z,yaw,pitch];
    };
    // Stagger the starting clocks and vary headways without changing
    // speed within a lane. Each driver stays in its own time slot.
    const slot=road.duration/r.count;
    const rng=AUS.util.rand(1807+103*r.stream);
    const start=[0.21,0.55,0.83,0.72,0.39,0.19,0.36,0.2,0.51,0.84,0.68][r.stream];
    const clocks=Array.from({length:r.count},(_,i)=>
      ((i+start+(rng()-0.5)*0.36+r.count)%r.count)*slot);
    return {length:road.length,period:road.duration,count:r.count,highway:true,
      distance:road.at,pose,phase:i=>clocks[i]};
  }
  function terminalTraffic(kit, roads) {
    const deck = roadProfile(kit,false), garage = roadProfile(kit,true);
    const normal = kit.offset(deck.pts,1);
    const upper = (sign,pull=()=>0) => {
      const points = deck.pts.map(([x,z],i) => {
        // Through traffic stays left. Only stopping cars enter the curb lane.
        const offset=sign*(1.775+0.6*Math.max(0,(deck.widths[i]-8.3)/10.7))-pull(i);
        return [x+(normal[i][0]-x)*offset,z+(normal[i][1]-z)*offset,deck.tops[i]];
      });
      const exit=AUS.roads.path(roads[807],roads);
      const seam=exit.findIndex(p=>kit.dist(p,deck.pts.at(-1))<0.1);
      if (seam>=0) {
        const tail=kit.offset(kit.resample(kit.fillet(exit.slice(seam),14,2),2),sign*1.775);
        for (const [x,z] of tail.slice(1)) points.push([x,z,0.015]);
      }
      return points;
    };
    const through=lane(upper(1),8.6,16);
    through.departure='through';
    const lanes=[through,...curbTraffic(lane,pull=>upper(-1,pull),
      dropoffs.map(s=>s.x),[3,0,6,2,5,1,7,4],'departure')];
    const spiral=rentalSpiral(kit,garage);
    const right=kit.offset(garage.pts,-1.78);
    const outbound=lane([
      ...spiral.pts.slice(0,-1).map(([x,z],i)=>[x,z,spiral.tops[i]]),
      ...garage.pts.map(([x,z],i)=>{
        const f=smooth((garage.widths[i]-6)/3.2);
        return [x+f*(right[i][0]-x),z+f*(right[i][1]-z),garage.tops[i]];
      }),
      ...kit.fillet(AUS.roads.path(roads[858],roads),7,1.5).slice(1).map(([x,z])=>[x,z,0.015])
    ],5.2,8);
    outbound.spiral=true;
    const {lower,bottom}=spiral;
    const street=kit.fillet([lower.pts.at(-1),[-211.3,-389.8],...AUS.roads.path(roads[983],roads)],7,1.5);
    const local=lane([
      ...spiral.pts.slice(0,bottom).map(([x,z],i)=>[x,z,spiral.tops[i]]),
      ...lower.pts.map(([x,z],i)=>[x,z,lower.tops[i]]),
      ...street.slice(1).map(([x,z])=>[x,z,0.024])
    ],5.2,7);
    local.rental='Rental street exit';
    // Alternate destinations every eight seconds. Spacing stays constant
    // throughout the shared approach even though the exits differ in length.
    for(const route of [outbound,local]){
      const split=route.distances[bottom], turn=split/route.speed;
      route.period=16*route.count;
      route.phase=i=>i*16+(route===local?8:0);
      // Ease from the shared speed to the one that fits this exit.
      const rest=route.length-split, time=route.period-turn, v=route.speed;
      const cruise=(rest-2*v*(1-Math.exp(-time/2)))/(time-2*(1-Math.exp(-time/2)));
      route.distance=t=>t<turn ? t*v :
        split+cruise*(t-turn)+2*(v-cruise)*(1-Math.exp(-(t-turn)/2));
      lanes.push(route);
    }
    for (const car of exitCars(roads)) {
      if (car.index===807 || car.index===1417 || car.index===983) continue; // joined to the terminal roads
      const pts=kit.offset(AUS.roads.path(roads[car.index],roads),car.offset);
      const route=lane(pts.map(([x,z])=>[x,z,0.015]),car.index===1417 ? 8 : 5,1);
      route.start=car.station;
      route.segment=car.index;
      lanes.push(route);
    }
    lanes.push(...arrivalTraffic(kit,roads,lane));
    const parkingPaths=parkingPlan(kit,roads).paths;
    for(const name of ['Red','Blue entry','Blue exit']){
      const points=[];
      for(const path of parkingPaths.filter(p=>p.name.startsWith(name))){
        path.pts.forEach(([x,z],i)=>{
          if(!i && points.length) return;
          points.push([x,z,path.tops[i]]);
        });
      }
      const route=lane(points,5.3,name==='Red'?8:4);
      route.garage=name;
      lanes.push(route);
    }
    for(const [stream,points] of AUS.roads.highway(roads).traffic.entries()){
      const speed=[22.1,24.3,26.4,21.8,23.9,25.7][stream];
      lanes.push({...lane(points,speed,Math.round(kit.length(points)/175)),stream});
    }
    // Keep wheels on the raised boulevard, including the two entry lanes.
    for(const [i,points] of AUS.roads.boulevardCrossings(roads).traffic.entries())
      lanes.push({...lane(points,12,Math.max(3,Math.round(kit.length(points)/115))),boulevard:true,stream:6+i});
    return lanes;
  }
  // Blend the speed on each side of a junction over three seconds.
  // Match both distance and velocity at the ends, so stop and merge
  // times farther along the route are unchanged.
  function easeJunctions(station,joins){
    const windows=joins.map(time=>{
      const a=time-1.5, b=time+1.5, x=station(a), y=station(b);
      const u=(station(a+0.01)-x)*300, v=(y-station(b-0.01))*300;
      return {a,b,x,y,u,v};
    });
    return t=>{
      for(const {a,b,x,y,u,v} of windows){
        if(t<=a || t>=b)continue;
        const f=(t-a)/3,g=1-f;
        return x+(y-x)*smooth(f)+f*g*(g*u-f*v);
      }
      return station(t);
    };
  }

  // Join the detailed curb and ramp animations to their feeder roads. Keep
  // the stop clocks local to the curb so adding approach distance cannot
  // change where a car pulls over or how long it waits for passengers.
  function publicTraffic(kit,roads,cityTraffic=false) {
    const core=terminalTraffic(kit,roads), result=[];
    const join=(ids,off=0)=>{
      const path=ids.flatMap((id,i)=>AUS.roads.path(roads[id],roads).slice(i?1:0));
      return kit.offset(kit.resample(kit.fillet(path,12,2),2),off);
    };
    const ground=pts=>pts.map(([x,z])=>[x,z,0.026]);
    const incoming=off=>join([494,209,1404,1403,1405],off);
    const outgoing=off=>join([805,1363,1361,1443,1362,1798,1797,333],off);
    const at=(route,d)=>{const [x,y,z]=route.pose(d);return [x,z,y];};
    // The hotel overpass is one continuous three-lane exit. Blend the
    // two departures lanes into its right lane, with gaps in the stream
    // for each rental car. Keep the bridge heights through the crest.
    const bridge=core.filter(r=>r.boulevard).slice(-3);
    // Continue past the fork on the far side of the hotel bridge. A
    // separate car spawning here used to overlap the exiting curb lanes.
    const exits=bridge.map((r,i)=>{
      const last=r.points.at(-1);
      const branch=i===0 ? join([751,1512]) : join([777,467],i===1?-1.775:1.775);
      const points=branch.map(([x,z],k)=>{
        const weight=1-smooth(k/12);
        return [x+(last[0]-branch[0][0])*weight,z+(last[1]-branch[0][1])*weight,0.026];
      });
      // Leave room at the far junction for crossing traffic.
      return lane(r.points.concat(points.slice(1,i===0?undefined:-7)),r.speed,r.count);
    });
    // The curb-stop groups share identical approach and exit geometry.
    const leads=new Map(), tails=new Map();
    function trip(r,before,after,spacing,offset=0,seconds=r.period||r.length/r.speed){
      const a=at(r,0), b=at(r,r.length);
      if(before.length && !leads.has(before))
        leads.set(before,lane([...ground(before.filter(p=>kit.dist(p,a)>1)),a],1,1));
      const lead=leads.get(before);
      const crossing=after.length && r.garage!=='Blue exit' ?
        exits[r.departure||r.spiral?0:r.arrival==='pickup'?1:2] : null;
      // The Red and rental exits enter the same downstream lane at
      // different locations. Only share tails between identical curb trips.
      const key=r.zone==null?r:after;
      if(after.length && !tails.has(key)){
        const aligned=ground(after);
        if(crossing){
          const start=at(crossing,0),end=after.at(-1);
          for(const point of aligned){
            const weight=smooth((end[1]+40-point[1])/40);
            for(let j=0;j<2;j++)point[j]+=(start[j]-end[j])*weight;
          }
          aligned[aligned.length-1]=start;
        }
        tails.set(key,lane([b,...aligned.filter(p=>kit.dist(p,b)>1)],1,1));
      }
      const tail=tails.get(key);
      const pre=lead?.length||0,post=tail?.length||0;
      const extra=crossing ? 64 : 0;
      const approachSpeed=r.zone==null ? 9 : 11.5;
      const count=Math.ceil((seconds+pre/approachSpeed+post/10+extra)/spacing);
      const period=count*spacing;
      const out=lead && tail ? post/10 : tail ? period-seconds-extra : 0;
      const enter=period-seconds-out-extra;
      // A common pace up to each fork prevents overtaking on the shared
      // approach. Only vary speed after a car has turned into its lane.
      const shared=r.garage==='Rental return'?115:r.garage==='Blue entry'?347:
        r.arrival==='through'||r.garage==='Red'?427:0;
      // Ease into the garage bends with the shared steering model. Map
      // its clock back to the reserved slot, preserving the merge time.
      const turns=r.garage ? AUS.steer.road(r.points,r.speed) : null;
      const inside=t=>{
        if(r.distance)return r.distance(t);
        if(turns)return turns.line.raw(turns.at(t*turns.duration/seconds));
        return r.length*t/seconds;
      };
      const joins=[];
      if(shared)joins.push(shared/9);
      if(lead)joins.push(enter);
      if(tail)joins.push(enter+seconds);
      if(crossing)joins.push(period-extra);
      const distance=easeJunctions(t=>{
        if(t<enter && pre){
          if(t*9<shared)return t*9;
          return shared+(pre-shared)*(t-shared/9)/(enter-shared/9);
        }
        if(t<enter+seconds || !post) return pre+inside(t-enter);
        if(crossing && t>=period-extra)
          return pre+r.length+post+crossing.length*(t-period+extra)/extra;
        return pre+r.length+post*(t-enter-seconds)/out;
      },joins);
      const pose=d=>{
        if(d<pre)return lead.pose(d);
        d-=pre;
        if(d<=r.length || !tail)return r.pose(Math.min(d,r.length));
        d-=r.length;
        return crossing && d>post ? crossing.pose(d-post) : tail.pose(d);
      };
      const {arrival,departure,garage,spiral,rental}=r;
      const length=pre+r.length+post+(crossing?.length||0);
      result.push({arrival,departure,garage,spiral,rental,length,count,period,distance,
        pose:steerAlong(pose,length),
        phase:i=>(period+i*spacing+enter+offset)%period});
    }
    const main=join([234,1771,1752]);
    const ramp=(off,end,start=1.775)=>kit.offset(main,1).map(([X,Z],i)=>{
      const [x,z]=main[i], f=smooth((z+390)/40);
      const shift=start+f*(off-start)+smooth((z+337)/56)*(end-off);
      return [x+(X-x)*shift,z+(Z-z)*shift];
    });
    const left=outgoing(5.325);
    const pickup=incoming(1.775).concat(ramp(-3.55,-1.775,-1.775));
    const drop=incoming(-5.325).concat(join([808],-1.775));
    const upperExit=outgoing(-5.325),lowerExit=outgoing(1.775),express=outgoing(-1.775);
    let group=0;
    for(const r of core){
      // Horizon owns the six continuous I-35 to SH 71 streams in full 3D.
      if(cityTraffic && r.stream<6) continue;
      if(r.departure==='through'){
        const merge=r.length/r.speed+kit.length(express)/10;
        trip(r,incoming(-1.775).concat(join([808],1.775)),express,8,merge-5.55);
      }
      else if(r.departure){
        // Alternate pairs of curb stops with the rental flyover at the
        // final merge. The first car has a two-second head start.
        const pair=group++;
        trip(r,drop,upperExit,160,9.65+16*Math.floor(pair/2)+2*(pair%2));
      }
      else if(r.arrival==='through')trip(r,incoming(5.325).concat(ramp(0,1.775)),left,8,r.length/7.2);
      else if(r.arrival)trip(r,pickup,lowerExit,r.period,r.start);
      else if(r.garage==='Red'){
        const time=r.length/5.3;
        trip(r,incoming(5.325).concat(ramp(3.55,4.75)),left,16,time+4.72+kit.dist(at(r,r.length),left[0])/10);
      }else if(r.garage==='Blue entry'){
        trip(r,join([494,209,1404,1403],5.325).concat(join([1539,1541]).slice(8)),[],16,1.4);
      }else if(r.garage==='Blue exit'){
        trip(r,[],join([1290,1289,297]),16);
      }else if(r.spiral){
        trip(r,[],join([1798,1797,333],-5.325).slice(5),16);
      }else if(r.rental){
        trip(r,[],left.filter(p=>p[1]<-405),16,8);
      }else if(r.segment==null && !bridge.includes(r))result.push(highwayTrip(r));
    }
    const access=parkingPlan(kit,roads);
    const entry=access.paths.find(p=>p.name==='Rental return');
    const rental=lane(entry.pts.map(([x,z],i)=>[x,z,entry.tops[i]]),5,1);
    rental.garage='Rental return';
    const side=join([238,239,1243],1.775);
    const feeder=join([494,209,1404],5.325);
    trip(rental,feeder.concat(side.slice(5).map(([x,z])=>[x,z+1.775*smooth((x+578)/24)])),[],16,6.2);
    // Keep one vehicle through each garage. Preserve the existing 16 s
    // slots at both ends, including the alternating spiral release.
    function connect(entryName,insideName,outgoing){
      const inbound=result.find(r=>r.garage===entryName);
      const exit=result.find(outgoing);
      const aisle=access.interiors.find(p=>p.name===insideName);
      const deck=lane(aisle.pts.map(([x,z],i)=>[x,z,aisle.tops[i]]),4.5,1);
      const turns=AUS.steer.road(deck.points,deck.speed);
      const slot=inbound.period/inbound.count;
      const shift=(inbound.phase(0)-exit.phase(0)+slot)%slot;
      const slots=Math.ceil(turns.duration/slot);
      const travel=slots*slot+shift;
      const start=inbound.period, finish=start+travel;
      const count=inbound.count+slots+exit.count,period=count*slot;
      // The two clocks have different origins. End the last leg just
      // upstream of its remote boundary, clear of the next intersection.
      const length=inbound.length+deck.length+exit.distance(exit.period-shift);
      const distance=easeJunctions(t=>{
        if(t<start)return inbound.distance(t);
        if(t<finish)return inbound.length+turns.line.raw(turns.at((t-start)*turns.duration/travel));
        return inbound.length+deck.length+exit.distance(t-finish);
      },[start,finish]);
      const sample=d=>{
        if(d<inbound.length)return inbound.pose(d);
        d-=inbound.length;
        return d<deck.length?deck.pose(d):exit.pose(d-deck.length);
      };
      result[result.indexOf(inbound)]={garage:entryName,length,count,period,distance,
        pose:steerAlong(sample,length),phase:i=>(inbound.phase(0)+i*slot)%period,
        interior:{start,finish},rental:exit.rental};
      result.splice(result.indexOf(exit),1);
    }
    connect('Blue entry','Blue circulation',r=>r.garage==='Blue exit');
    connect('Rental return','Rental circulation',r=>r.rental);
    return result;
  }
  AUS.pieces.context = {
    publicTraffic,
    exitCars, terminalTraffic, dropoffs, lowerRoads, arrivalProfile, innerPier, outerPier,
    roadProfile, rentalSpiral, rentalRoof, garageLinks, parking, parkingPlan,
    isTerminalBridge: r => (r.bridge || r.layer > 0) && (r.name === 'Presidential Boulevard' || r.kind === 'secondary_link')
      && r.p.every(([x,z]) => x > -660 && x < -200 && z > -110 && z < -60),
    onDeck(p, clearance = 0) {
      if (p[0] < -730-clearance || p[0] > 30+clearance || p[1] > -58+clearance || p[1] < -540-clearance) return false;
      const near = (line,w) => line.some((q,i) => i && AUS.util.segDist(p,line[i-1],q) < w);
      return near(departures,11+clearance) || near(flyover,6+clearance);
    },
    label: 'Landside, masts and fences',
    build(ctx) {
      const { THREE, kit, group } = ctx;
      const V3 = THREE.Vector3, PI = Math.PI;

      /* ------------------------------------------------------------------ textures (painted once, shared) */
      const tex = (w, h, draw, o) => kit.canvasTexture(w, h, draw, Object.assign({ repeat: [1, 1] }, o));
      const speckle = (g, w, h, n, r, colors, a0, a1, size = 2.2) => {
        for (let i = 0; i < n; i++) { g.globalAlpha = a0 + r() * (a1 - a0); g.fillStyle = colors[(r() * colors.length) | 0]; const s = 1 + r() * size; g.fillRect(r() * w, r() * h, s, s); }
        g.globalAlpha = 1;
      };
      const tConcrete = tex(512, 512, (g, w, h) => {
        const r = kit.rand(11);
        g.fillStyle = '#c9c3b8'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 9000, r, ['#b2ab9f', '#d9d3c8', '#bab3a7', '#e0dbd1'], 0.15, 0.5);
        for (let i = 0; i < 26; i++) {       // rain streaks running down
          const x = r() * w, y = r() * h, len = 40 + r() * 170, gr = g.createLinearGradient(0, y, 0, y + len);
          gr.addColorStop(0, 'rgba(60,52,44,0.17)'); gr.addColorStop(1, 'rgba(60,52,44,0)');
          g.fillStyle = gr; g.fillRect(x, y, 3 + r() * 10, len);
        }
        g.strokeStyle = 'rgba(40,36,30,0.33)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
        g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
      });
      const tAsphalt = tex(512, 512, (g, w, h) => {
        const r = kit.rand(12);
        g.fillStyle = '#9a9c9d'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 16000, r, ['#7b7d7f', '#b1b3b4', '#8a8c8e', '#a6a8a9', '#6c6e70'], 0.2, 0.6);
        for (let i = 0; i < 9; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 80, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(30,30,32,0.07)'); gr.addColorStop(1, 'rgba(30,30,32,0)'); g.fillStyle = gr; g.fillRect(x - s, y - s, 2 * s, 2 * s); }
        g.strokeStyle = 'rgba(25,25,27,0.5)'; g.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) { let x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 60; y += (r() - 0.3) * 40; g.lineTo(x, y); } g.stroke(); }
      });
      const tSiding = tex(256, 256, (g, w, h) => {          // ribbed metal wall panel, ribs upright
        const r = kit.rand(31);
        for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#f2f2f0'); gr.addColorStop(0.45, '#e2e2df'); gr.addColorStop(0.55, '#b9b9b6'); gr.addColorStop(0.75, '#cfcfcc'); gr.addColorStop(1, '#f2f2f0'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
        for (let i = 0; i < 18; i++) { const x = r() * w, y = r() * h, len = 30 + r() * 120, s = g.createLinearGradient(0, y, 0, y + len); s.addColorStop(0, 'rgba(70,55,40,0.14)'); s.addColorStop(1, 'rgba(70,55,40,0)'); g.fillStyle = s; g.fillRect(x, y, 2 + r() * 6, len); }
        g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, w, 2);
      });
      const tSeam = tex(256, 256, (g, w, h) => {            // standing seam roof, seams along v
        const r = kit.rand(32);
        g.fillStyle = '#e4e4e2'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 2500, r, ['#d2d2d0', '#f0f0ee', '#c6c6c4'], 0.15, 0.4);
        for (let x = 0; x < w; x += 64) { g.fillStyle = '#fafaf8'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(40,40,42,0.5)'; g.fillRect(x + 3, 0, 4, h); }
        for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(60,55,50,' + (0.04 + r() * 0.07) + ')'; g.fillRect(0, r() * h, w, 4 + r() * 22); }
      });
      const tMembrane = tex(1024, 1024, (g, w, h) => {      // a white flat roof with seams, ponding stains and dirt
        const r = kit.rand(33);
        g.fillStyle = '#dcd9d2'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 20000, r, ['#cfccc5', '#e6e3dd', '#c6c2ba'], 0.12, 0.4);
        for (let i = 0; i < 60; i++) { const x = r() * w, y = r() * h, s = 30 + r() * 130, gr = g.createRadialGradient(x, y, 0, x, y, s); gr.addColorStop(0, 'rgba(92,84,72,' + (0.06 + r() * 0.12) + ')'); gr.addColorStop(1, 'rgba(92,84,72,0)'); g.fillStyle = gr; g.save(); g.translate(x, y); g.scale(1, 0.4 + r()); g.translate(-x, -y); g.fillRect(x - s, y - s * 2.5, 2 * s, 5 * s); g.restore(); }
        for (let i = 0; i < 50; i++) { const x = r() * w, y = r() * h, len = 60 + r() * 260, gr = g.createLinearGradient(0, y, 0, y + len); gr.addColorStop(0, 'rgba(80,74,66,0.16)'); gr.addColorStop(1, 'rgba(80,74,66,0)'); g.fillStyle = gr; g.fillRect(x, y, 4 + r() * 16, len); }
        g.strokeStyle = 'rgba(70,66,60,0.28)'; g.lineWidth = 1.5;
        for (let k = 0; k <= w; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, h); g.stroke(); }
        for (let k = 0; k <= h; k += 512) { g.beginPath(); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
      });
      const tOffice = tex(512, 256, (g, w, h) => {          // one bay, one floor of a tilt-up office wall
        const r = kit.rand(34);
        g.fillStyle = '#cdc5b6'; g.fillRect(0, 0, w, h);
        speckle(g, w, h, 6000, r, ['#bbb3a4', '#d9d2c4', '#c3bbac'], 0.15, 0.45);
        for (let i = 0; i < 10; i++) { const x = r() * w, len = 30 + r() * 90, s = g.createLinearGradient(0, h * 0.64, 0, h * 0.64 + len); s.addColorStop(0, 'rgba(60,50,40,0.22)'); s.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = s; g.fillRect(x, h * 0.64, 3 + r() * 7, len); }
        const gr = g.createLinearGradient(0, h * 0.24, 0, h * 0.64); gr.addColorStop(0, '#5a7084'); gr.addColorStop(0.5, '#2a3742'); gr.addColorStop(1, '#161d24');
        g.fillStyle = gr; g.fillRect(w * 0.1, h * 0.24, w * 0.8, h * 0.4);
        g.fillStyle = '#3b3f43'; for (let k = 0; k <= 4; k++) g.fillRect(w * (0.1 + 0.2 * k) - 3, h * 0.24, 6, h * 0.4);
        g.fillRect(w * 0.1, h * 0.24 - 3, w * 0.8, 6); g.fillRect(w * 0.1, h * 0.64 - 3, w * 0.8, 6);
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, 0, 3, h); g.fillRect(0, 0, w, 3); g.fillRect(0, h * 0.86, w, 2);
      });
      const tPortable = tex(512, 256, (g, w, h) => {        // lap siding with a window and a door, for the portable buildings
        const r = kit.rand(35);
        g.fillStyle = '#e6e1d4'; g.fillRect(0, 0, w, h);
        for (let y = 0; y < h; y += 10) { g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(0, y + 2, w, 2); }
        speckle(g, w, h, 1500, r, ['#cfc9bb', '#f0ece2'], 0.2, 0.5);
        g.fillStyle = '#f4f2ec'; g.fillRect(w * 0.14 - 5, h * 0.22 - 5, w * 0.2 + 10, h * 0.36 + 10);
        const gr = g.createLinearGradient(0, h * 0.22, 0, h * 0.58); gr.addColorStop(0, '#50606d'); gr.addColorStop(1, '#1b2228'); g.fillStyle = gr; g.fillRect(w * 0.14, h * 0.22, w * 0.2, h * 0.36);
        g.fillStyle = '#f4f2ec'; g.fillRect(w * 0.24 - 2, h * 0.22, 4, h * 0.36);
        g.fillStyle = '#8f8a7c'; g.fillRect(w * 0.62, h * 0.16, w * 0.15, h * 0.72);
        g.fillStyle = '#1f262c'; g.fillRect(w * 0.655, h * 0.22, w * 0.08, h * 0.2);
        g.fillStyle = '#4a4d4f'; g.fillRect(0, h * 0.88, w, h * 0.12);
      });
      const tChain = kit.canvasTexture(128, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(196,201,204,0.95)'; g.lineWidth = 1.7;
        for (let k = -h; k < w + h; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + h, h); g.stroke(); g.beginPath(); g.moveTo(k, h); g.lineTo(k + h, 0); g.stroke(); }
      }, { repeat: [1, 1] });
      const tWire = kit.canvasTexture(64, 64, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(178,184,188,0.95)'; g.lineWidth = 2;
        for (const y of [8, 32, 56]) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = 6; x < w; x += 16) { g.beginPath(); g.moveTo(x - 3, y - 4); g.lineTo(x + 3, y + 4); g.moveTo(x + 3, y - 4); g.lineTo(x - 3, y + 4); g.stroke(); } }
      }, { repeat: [1, 1] });
      const LEAN = AUS.LOOK.lean && AUS.trees;   // the lean look takes its trees from the shared builder in landside.js
      const tLeaf = LEAN ? null : kit.canvasTexture(1024, 512, (g, w, h) => {   // left half: dense foliage. right half: a leafy tuft on clear
        const r = kit.rand(36), greens = ['#2c3a20', '#374726', '#42542c', '#4e6034', '#263219', '#5a6b3b', '#33421f'];
        g.clearRect(0, 0, w, h); g.fillStyle = '#2f3b22'; g.fillRect(0, 0, w / 2, h);
        const leaf = (x, y, s, c) => { g.fillStyle = c; g.save(); g.translate(x, y); g.rotate(r() * PI); g.beginPath(); g.ellipse(0, 0, s, s * 0.5, 0, 0, 2 * PI); g.fill(); g.restore(); };
        for (let i = 0; i < 5200; i++) { g.globalAlpha = 0.6 + r() * 0.4; leaf(r() * w / 2, r() * h, 3 + r() * 7, greens[(r() * greens.length) | 0]); }
        for (let i = 0; i < 500; i++) { g.globalAlpha = 0.5; leaf(r() * w / 2, r() * h, 3 + r() * 5, '#10160c'); }
        g.globalAlpha = 1;
        for (let i = 0; i < 1500; i++) { const a = r() * 2 * PI, d = Math.pow(r(), 0.7) * 235, x = w * 0.75 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d; leaf(x, y, 5 + r() * 11, greens[(r() * greens.length) | 0]); }
      });
      const tFan = kit.canvasTexture(256, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h); g.fillStyle = '#17191b'; g.beginPath(); g.arc(128, 128, 126, 0, 2 * PI); g.fill();
        g.fillStyle = '#d6d3c8';
        for (let k = 0; k < 6; k++) { g.save(); g.translate(128, 128); g.rotate((k * PI) / 3 + 0.2); g.beginPath(); g.moveTo(6, -8); g.lineTo(118, -22); g.lineTo(120, 4); g.lineTo(8, 9); g.closePath(); g.fill(); g.restore(); }
        g.fillStyle = '#b9b6ab'; g.beginPath(); g.arc(128, 128, 22, 0, 2 * PI); g.fill();
        g.strokeStyle = '#8a8d8f'; g.lineWidth = 5; g.beginPath(); g.arc(128, 128, 124, 0, 2 * PI); g.stroke();
      });
      const tGlow = kit.canvasTexture(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,244,220,1)'); gr.addColorStop(0.18, 'rgba(255,226,170,0.55)'); gr.addColorStop(0.5, 'rgba(255,200,130,0.14)'); gr.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
      const tSign = kit.canvasTexture(512, 256, (g, w, h) => {    // fence and stop signs
        const font = (px, wt) => `${wt || 600} ${px}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
        g.translate(0, -256);
        g.fillStyle = '#f3f3f0'; g.fillRect(0, 256, 192, 256); g.strokeStyle = '#b3201c'; g.lineWidth = 8; g.strokeRect(8, 264, 176, 240);
        g.fillStyle = '#b3201c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font(30, 700);
        ['RESTRICTED', 'AREA'].forEach((t, i) => g.fillText(t, 96, 312 + i * 38));
        g.fillStyle = '#1b1b1b'; g.font = font(19); ['Authorized', 'personnel only', 'ID must be', 'displayed'].forEach((t, i) => g.fillText(t, 96, 396 + i * 26));
        g.fillStyle = '#b3201c'; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4; g.lineTo(352 + Math.cos(a) * 124, 384 + Math.sin(a) * 124); } g.closePath(); g.fill();
        g.strokeStyle = '#f3f3f0'; g.lineWidth = 7; g.beginPath(); for (let k = 0; k < 8; k++) { const a = (k + 0.5) * PI / 4; g.lineTo(352 + Math.cos(a) * 110, 384 + Math.sin(a) * 110); } g.closePath(); g.stroke();
        g.fillStyle = '#f3f3f0'; g.font = font(72, 700); g.fillText('STOP', 352, 388);
      });
      const tSock = kit.canvasTexture(64, 16, (g, w, h) => { for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#f2f0ea' : '#f26a1b'; g.fillRect((k * w) / 5, 0, w / 5 + 1, h); } });

      /* ------------------------------------------------------------------ materials */
      const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9, metalness: 0, vertexColors: true }, o));
      const M = {
        concrete: std({ map: tConcrete }),
        asphalt: std({ map: tAsphalt, roughness: 0.95 }),
        siding: std({ map: tSiding, roughness: 0.6, metalness: 0.25 }),
        seam: std({ map: tSeam, roughness: 0.5, metalness: 0.35 }),
        membrane: std({ map: tMembrane }),
        office: std({ map: tOffice, roughness: 0.8 }),
        portable: std({ map: tPortable, roughness: 0.8 }),
        paint: std({ roughness: 0.7 }),
        metal: std({ roughness: 0.42, metalness: 0.8 }),
        chain: std({ map: tChain, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6, alphaTest: 0.04 }),
        wire: std({ map: tWire, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6, alphaTest: 0.04 }),
        fan: std({ map: tFan, alphaTest: 0.5 }),
        sign: std({ map: tSign, roughness: 0.6, alphaTest: 0.5, side: THREE.DoubleSide }),
        lamp: new THREE.MeshStandardMaterial({ color: 0x2a2620, emissive: 0xffe9c4, emissiveIntensity: 3.2, roughness: 0.4 }),
        leaf: LEAN ? null : std({ map: tLeaf, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95 }),
        car: std({ roughness: 0.36, metalness: 0.55, envMapIntensity: 0.9 }),
        sock: new THREE.MeshStandardMaterial({ map: tSock, side: THREE.DoubleSide, roughness: 0.9 }),
      };
      if (LEAN) for (const m of [M.concrete, M.asphalt]) AUS.curbLight(m);

      /* ------------------------------------------------------------------ geometry gathered by material */
      const buckets = [];
      const raw = () => ({ p: [], n: [], u: [], c: [], i: [], tint: [1, 1, 1] });
      const bucket = (material, o = {}) => { const b = Object.assign(raw(), { material, cast: o.cast !== false, receive: o.receive !== false, order: o.order || 0 }); buckets.push(b); return b; };
      const lin = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
      const tint = (b, hex) => { b.tint = lin(hex); return b; };
      const vert = (b, x, y, z, nx, ny, nz, u, v) => { b.p.push(x, y, z); b.n.push(nx, ny, nz); b.u.push(u, v); b.c.push(b.tint[0], b.tint[1], b.tint[2]); return b.p.length / 3 - 1; };
      const toGeometry = (b) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
        g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
        g.setIndex(b.i);
        return g;
      };
      /* a flat four-cornered face; `want` is a direction it should look along */
      function quad(b, A, B, C, E, want, uv) {
        const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = E[0] - A[0], vy = E[1] - A[1], vz = E[2] - A[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        const flip = want && nx * want[0] + ny * want[1] + nz * want[2] < 0;
        if (flip) { nx = -nx; ny = -ny; nz = -nz; }
        const q = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
        const a = vert(b, A[0], A[1], A[2], nx, ny, nz, q[0][0], q[0][1]), c = vert(b, B[0], B[1], B[2], nx, ny, nz, q[1][0], q[1][1]), d = vert(b, C[0], C[1], C[2], nx, ny, nz, q[2][0], q[2][1]), e = vert(b, E[0], E[1], E[2], nx, ny, nz, q[3][0], q[3][1]);
        if (flip) b.i.push(a, d, c, a, e, d); else b.i.push(a, c, d, a, d, e);
      }
      const area2 = (pts) => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
      /* upright walls around an outline (closed) or along a line; faces look outward (or to the left of a line) */
      function walls(b, pts, y0, y1, tu, tv, o = {}) {
        const closed = o.closed !== false, s = (closed ? Math.sign(area2(pts)) || 1 : 1) * (o.flip ? -1 : 1), n = pts.length, vf = o.vFrom === undefined ? 0 : o.vFrom;
        let run = o.u0 || 0;
        for (let i = 0; i < (closed ? n : n - 1); i++) {
          const a = pts[i], c = pts[(i + 1) % n], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz);
          if (L < 1e-6) continue;
          const u0 = run / tu, u1 = (run + L) / tu, v0 = (y0 - vf) / tv, v1 = (y1 - vf) / tv; run += L;
          quad(b, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [(s * dz) / L, 0, (-s * dx) / L], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
          if (o.both) quad(b, [a[0], y0, a[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [a[0], y1, a[1]], [(-s * dz) / L, 0, (s * dx) / L], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
        }
      }
      /* a flat lid on an outline. o: holes, down, dir (angle of the texture's u axis), u0, v0 */
      function cap(b, pts, y, tile, o = {}) {
        const holes = o.holes || [], all = pts.concat(...holes), V2 = (p) => new THREE.Vector2(p[0], p[1]);
        const tris = THREE.ShapeUtils.triangulateShape(pts.map(V2), holes.map((h) => h.map(V2)));
        const base = b.p.length / 3, ny = o.down ? -1 : 1, ca = Math.cos(o.dir || 0), sa = Math.sin(o.dir || 0);
        for (const p of all) vert(b, p[0], y, p[1], 0, ny, 0, (p[0] * ca + p[1] * sa) / tile, (-p[0] * sa + p[1] * ca) / tile);
        for (const t of tris) {
          const A = all[t[0]], B = all[t[1]], C = all[t[2]], up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) < 0;
          if (up !== !!o.down) b.i.push(base + t[0], base + t[1], base + t[2]); else b.i.push(base + t[0], base + t[2], base + t[1]);
        }
      }
      /* a box in any attitude: center of its base, size, then turns about x, y, z. o.top: another bucket for the lid */
      const m4 = new THREE.Matrix4(), eul = new THREE.Euler(), tv3 = new V3();
      function box(b, cx, y0, cz, sx, sy, sz, ry = 0, tile = 1, o = {}) {
        m4.makeRotationFromEuler(eul.set(o.rx || 0, ry, o.rz || 0, 'YXZ'));
        const hx = sx / 2, hz = sz / 2, piv = o.pivot === undefined ? 0 : o.pivot;
        const P = (lx, ly, lz) => { tv3.set(lx, ly - piv, lz).applyMatrix4(m4); return [cx + tv3.x, y0 + piv + tv3.y, cz + tv3.z]; };
        const N = (x, y, z) => { tv3.set(x, y, z).applyMatrix4(m4); return [tv3.x, tv3.y, tv3.z]; };
        const tvv = o.tv || tile, face = (bb, A, B, C, E, n, w, h, v0) => quad(bb, P(...A), P(...B), P(...C), P(...E), N(...n), [[0, v0 / tvv], [w / tile, v0 / tvv], [w / tile, (v0 + h) / tvv], [0, (v0 + h) / tvv]]);
        face(b, [-hx, 0, hz], [hx, 0, hz], [hx, sy, hz], [-hx, sy, hz], [0, 0, 1], sx, sy, 0);
        face(b, [hx, 0, hz], [hx, 0, -hz], [hx, sy, -hz], [hx, sy, hz], [1, 0, 0], sz, sy, 0);
        face(b, [hx, 0, -hz], [-hx, 0, -hz], [-hx, sy, -hz], [hx, sy, -hz], [0, 0, -1], sx, sy, 0);
        face(b, [-hx, 0, -hz], [-hx, 0, hz], [-hx, sy, hz], [-hx, sy, -hz], [-1, 0, 0], sz, sy, 0);
        if (o.top !== false) face(o.top || b, [-hx, sy, hz], [hx, sy, hz], [hx, sy, -hz], [-hx, sy, -hz], [0, 1, 0], sx, sz, 0);
        if (o.bottom) face(b, [-hx, 0, hz], [hx, 0, hz], [hx, 0, -hz], [-hx, 0, -hz], [0, -1, 0], sx, sz, 0);
      }
      /* an upright round column or shell, smooth. o: tu, tv, top, inside, bottomless */
      function cyl(b, cx, y0, cz, r0, r1, h, seg = 12, o = {}) {
        const tu = o.tu || 1, tvv = o.tv || 1, base = b.p.length / 3, slope = (r0 - r1) / h, nl = Math.hypot(1, slope), k = o.inside ? -1 : 1, circ = PI * (r0 + r1);
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * 2 * PI, c = Math.cos(a), s = Math.sin(a), u = ((i / seg) * circ) / tu;
          vert(b, cx + c * r0, y0, cz + s * r0, (k * c) / nl, (k * slope) / nl, (k * s) / nl, u, y0 / tvv);
          vert(b, cx + c * r1, y0 + h, cz + s * r1, (k * c) / nl, (k * slope) / nl, (k * s) / nl, u, (y0 + h) / tvv);
        }
        for (let i = 0; i < seg; i++) { const a = base + 2 * i; if (o.inside) b.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); else b.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
        if (o.top) disc(o.topBucket || b, cx, y0 + h, cz, 0, r1, seg, o.capTile || 1);
      }
      /* a flat ring or disc facing up */
      function disc(b, cx, y, cz, r0, r1, seg = 16, tile = 1, down) {
        const base = b.p.length / 3, ny = down ? -1 : 1;
        for (let i = 0; i <= seg; i++) { const a = (i / seg) * 2 * PI, c = Math.cos(a), s = Math.sin(a); vert(b, cx + c * r0, y, cz + s * r0, 0, ny, 0, (cx + c * r0) / tile, (cz + s * r0) / tile); vert(b, cx + c * r1, y, cz + s * r1, 0, ny, 0, (cx + c * r1) / tile, (cz + s * r1) / tile); }
        for (let i = 0; i < seg; i++) { const a = base + 2 * i; if (down) b.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); else b.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
      }
      /* a round bar between two points in space */
      const e1 = new V3(), e2 = new V3(), dv = new V3(), upv = new V3();
      function tube(b, A, B, r, seg = 6, r2) {
        dv.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize();
        upv.set(0, 1, 0); if (Math.abs(dv.y) > 0.95) upv.set(1, 0, 0);
        e1.crossVectors(upv, dv).normalize(); e2.crossVectors(dv, e1).normalize();
        const base = b.p.length / 3, rb = r2 === undefined ? r : r2;
        for (let i = 0; i <= seg; i++) {
          const a = (i / seg) * 2 * PI, c = Math.cos(a), s = Math.sin(a), nx = e1.x * c + e2.x * s, ny = e1.y * c + e2.y * s, nz = e1.z * c + e2.z * s;
          vert(b, A[0] + nx * r, A[1] + ny * r, A[2] + nz * r, nx, ny, nz, i / seg, 0);
          vert(b, B[0] + nx * rb, B[1] + ny * rb, B[2] + nz * rb, nx, ny, nz, i / seg, 1);
        }
        for (let i = 0; i < seg; i++) { const a = base + 2 * i; b.i.push(a, a + 2, a + 1, a + 2, a + 3, a + 1); }
      }
      /* a wall with thickness along a line. y0 and y1 may be numbers or one value per point */
      function thickWall(b, pts, y0, y1, thick, tile, o = {}) {
        const L = kit.offset(pts, thick / 2, o.closed), R = kit.offset(pts, -thick / 2, o.closed), n = pts.length;
        const Y0 = (i) => (Array.isArray(y0) ? y0[i] : y0), Y1 = (i) => (Array.isArray(y1) ? y1[i] : y1);
        let run = 0;
        for (let i = 0; i < (o.closed ? n : n - 1); i++) {
          const j = (i + 1) % n, len = kit.dist(pts[i], pts[j]);
          if (len < 1e-6) continue;
          const u0 = run / tile, u1 = (run + len) / tile, nx = (pts[j][1] - pts[i][1]) / len, nz = -(pts[j][0] - pts[i][0]) / len; run += len;
          const uv = [[u0, Y0(i) / tile], [u1, Y0(j) / tile], [u1, Y1(j) / tile], [u0, Y1(i) / tile]];
          quad(b, [L[i][0], Y0(i), L[i][1]], [L[j][0], Y0(j), L[j][1]], [L[j][0], Y1(j), L[j][1]], [L[i][0], Y1(i), L[i][1]], [nx, 0, nz], uv);
          quad(b, [R[i][0], Y0(i), R[i][1]], [R[j][0], Y0(j), R[j][1]], [R[j][0], Y1(j), R[j][1]], [R[i][0], Y1(i), R[i][1]], [-nx, 0, -nz], uv);
          quad(b, [L[i][0], Y1(i), L[i][1]], [L[j][0], Y1(j), L[j][1]], [R[j][0], Y1(j), R[j][1]], [R[i][0], Y1(i), R[i][1]], [0, 1, 0], [[u0, 0], [u1, 0], [u1, thick / tile], [u0, thick / tile]]);
        }
        if (!o.closed) for (const i of [0, n - 1]) { const k = i ? n - 2 : 1, w = [pts[i][0] - pts[k][0], 0, pts[i][1] - pts[k][1]]; quad(b, [L[i][0], Y0(i), L[i][1]], [R[i][0], Y0(i), R[i][1]], [R[i][0], Y1(i), R[i][1]], [L[i][0], Y1(i), L[i][1]], w, [[0, Y0(i) / tile], [thick / tile, Y0(i) / tile], [thick / tile, Y1(i) / tile], [0, Y1(i) / tile]]); }
      }
      /* a pitched roof on a rectangle turned by ry: ridge along local x. Gable ends go to bucket `ends` */
      function gable(b, cx, cz, sx, sz, eave, ridge, ry, ends, tile = 1.8) {
        const c = Math.cos(ry), s = Math.sin(ry), P = (lx, y, lz) => [cx + lx * c + lz * s, y, cz - lx * s + lz * c], hx = sx / 2, hz = sz / 2, sl = Math.hypot(hz, ridge - eave);
        quad(b, P(-hx, eave, hz), P(hx, eave, hz), P(hx, ridge, 0), P(-hx, ridge, 0), [0, 1, 0], [[0, 0], [0, sx / tile], [sl / tile, sx / tile], [sl / tile, 0]].map((q) => [q[1], q[0]]));
        quad(b, P(hx, eave, -hz), P(-hx, eave, -hz), P(-hx, ridge, 0), P(hx, ridge, 0), [0, 1, 0], [[0, 0], [0, sx / tile], [sl / tile, sx / tile], [sl / tile, 0]].map((q) => [q[1], q[0]]));
        if (ends) for (const k of [-1, 1]) { const A = P(k * hx, eave, hz), B = P(k * hx, eave, -hz), C = P(k * hx, ridge, 0), nrm = [k * c, 0, -k * s]; quad(ends, A, B, C, C, nrm, [[0, 0], [1, 0], [0.5, 0.3], [0.5, 0.3]]); }
      }
      /* a hipped (pyramid) roof */
      function pyramid(b, cx, y, cz, sx, sz, h, ry) {
        const c = Math.cos(ry), s = Math.sin(ry), P = (lx, yy, lz) => [cx + lx * c + lz * s, yy, cz - lx * s + lz * c], hx = sx / 2, hz = sz / 2, top = P(0, y + h, 0);
        const cs = [P(-hx, y, hz), P(hx, y, hz), P(hx, y, -hz), P(-hx, y, -hz)];
        for (let k = 0; k < 4; k++) quad(b, cs[k], cs[(k + 1) % 4], top, top, [0, 1, 0], [[0, 0], [1, 0], [0.5, 1], [0.5, 1]]);
      }
      const rectPts = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      const footprints = [];                       // outlines that trees must stay out of
      const B = {
        concrete: bucket(M.concrete), asphalt: bucket(M.asphalt), siding: bucket(M.siding), seam: bucket(M.seam),
        membrane: bucket(M.membrane), office: bucket(M.office), portable: bucket(M.portable), paint: bucket(M.paint), metal: bucket(M.metal),
        chain: bucket(M.chain, { cast: false, order: 3 }), wire: bucket(M.wire, { cast: false, order: 3 }),
        fan: bucket(M.fan, { cast: false }), sign: bucket(M.sign), lamp: bucket(M.lamp, { cast: false }),
      };
      const lampsBig = [], lampsSmall = [];        // where glows go: floodlight heads, street light lenses

      // Landside builds all rental parking floors. Only the ramp, its
      // approach and the exposed parapets beside the roof opening live here.
      const garage=parking.rental.outline, GH=parking.rental.level*parking.rental.floors;
      footprints.push(garage);
      {
        const spiral=rentalSpiral(kit);
        tint(B.concrete,'#dfdbd1');
        cap(B.concrete,rectPts(-222.5,-370.75,-216.5,-367),GH+0.17,3);
        thickWall(B.concrete,[[-222.5,-367],[-216.5,-367],[-216.5,-370.75]],GH-0.35,GH+0.17,0.3,3);
        thickWall(B.concrete,[[-235.25,-376.56],[-216.5,-376.56]],GH-0.35,GH+0.93,0.36,3);
        for(const x of [-229.65,-221.35])
          thickWall(B.concrete,[[x,-293],[x,-342]],GH-parking.rental.level,GH+1.1,0.3,3);
        thickWall(B.concrete,[[-229.8,-292.85],[-221.2,-292.85]],GH-0.28,GH+1.1,0.3,3);
        // Turn directly into the eastern parking aisle, centered on the
        // open strip between the two 5.2 m rows of stalls.
        const aisle=rentalRoof(kit);
        const start=aisle.findIndex(([,z])=>z>=-370.75);
        const lane=aisle.slice(start);
        lane[0]=[-207.5,-370.75];
        const left=kit.offset(lane,3),right=kit.offset(lane,-3);
        cap(tint(B.asphalt,'#96999c'),left.concat(right.reverse()),GH+0.032,9);
        cap(B.asphalt,[[-243,-376.75],[-235.25,-376.75],[-235.25,-370.75],[-243,-370.75]],GH+0.032,9);
        for(const side of [1,-1]){
          const lines=[2.28,2.42].map(d=>kit.offset(lane,d*side));
          const v=(i,k)=>[lines[k][i][0],GH+0.055,lines[k][i][1]];
          for(let i=1;i<lane.length;i++){
            const [x,z]=lane[i];
            if(side>0 && z<-373.7 && (x<-217 || Math.abs(x+207.5)<3.6))continue;
            quad(tint(B.paint,side>0?'#efbf52':'#faf8ef'),v(i-1,0),v(i-1,1),v(i,1),v(i,0),[0,1,0]);
          }
        }
        thickWall(tint(B.concrete,'#e5dfd5'),[[-216.5,-370.75],[-222.5,-370.75],[-222.5,-364]],GH-0.35,GH+1.1,0.28,3);
        const {hx,hz,tops,bend,entry,bottom,steps}=spiral;
        const ring=Array.from({length:steps},(_,i)=>{
          const a=i*2*PI/steps;
          return [hx+13*Math.cos(a),hz+13*Math.sin(a)];
        });
        footprints.push(ring);
        // Individual columns support every winding, with open exits.
        disc(tint(B.asphalt,'#898a87'),hx,0.05,hz,0,6.95,steps,5);
        tint(B.concrete,'#d0cbbf');
        for(let k=0;k<steps;k+=4){
          const i=entry+k, a=PI*(0.5+k*2/steps);
          const post=(r,y)=>box(B.concrete,hx+r*Math.cos(a),0,hz+r*Math.sin(a),
            0.48,y,0.48,-a,3);
          post(6.76,tops[i]);
          // Open portals for the tangents on the south and northeast.
          if(k>4 && k<32 || k>=48 && k<=56)post(13.12,tops[i]);
          // Recessed fixtures beneath the helical slab.
          if(k%8===0)for(const profile of [spiral,spiral.lower]){
            const end=profile===spiral ? bottom : profile.end;
            for(let j=(profile===spiral?entry:0)+k;j<end;j+=steps){
              if(profile.tops[j]<3.5)continue;
              const [x,z]=profile.pts[j];
              box(B.lamp,x,profile.tops[j]-0.46,z,1.25,0.07,0.14,-a,1,{bottom:true});
            }
          }
        }
        function rampDeck(profile,down){
          const {pts,tops,widths}=profile;
          const v=viaduct(pts,widths,tops,{depth:0.38,road:'#96999c',spiral,down});
          const at=(i,d)=>[pts[i][0]+d*v.nrm[i][0],tops[i]+0.018,pts[i][1]+d*v.nrm[i][1]];
          for(let i=1;i<pts.length;i++){
            for(const side of [-1,1]){
              if(down ? (side===1 && i<=11) || i>profile.end+9 :
                (side===-1 && ((i>bend && i<entry) || (i>bottom && i<=bottom+12))))continue;
              const edge=(j,w)=>at(j,side*(widths[j]/2-0.65+w));
              quad(tint(B.paint,side>0?'#efbf52':'#faf8ef'),edge(i-1,-0.075),edge(i-1,0.075),
                edge(i,0.075),edge(i,-0.075),[0,1,0]);
            }
            if(i>2 && i%16===7 && (down?i>11:Math.abs(i-bottom)>11)){
              for(const side of [-1,1])
                quad(tint(B.paint,'#faf8ef'),at(i-1,side*0.82),at(i-1,side*0.46),
                  at(i,0),at(i,side*0.35),[0,1,0]);
            }
          }
        }
        rampDeck(spiral,false);
        rampDeck(spiral.lower,true);
        for(const [x,z,dx,dz] of [[-186,-373.75,-1,0],[-198,-373.75,-1,0],
          [-207.5,-349,0,1],[-207.5,-317,0,1],[-190,-285,1,0],
          [-172.7,-314,0,-1],[-172.7,-349,0,-1]]){
          const point=(d,w)=>[x+dx*d-dz*w,GH+0.052,z+dz*d+dx*w];
          for(const side of [-1,1])quad(tint(B.paint,'#faf8ef'),point(-1,side*0.9),
            point(-1,side*0.5),point(0.5,0),point(0.5,side*0.4),[0,1,0]);
        }
      }

      // The full Red Garage, including the part east of the detail seam,
      // is built by landside.js. Keep the old slice and parked cars out.
      const redGarage=ctx.field.buildings.find(b=>b.name?.endsWith('Red Garage')).p;
      const access=parkingPlan(kit,ctx.field.roads);
      footprints.push(redGarage,parking.lot);

      /* ================================================================== the covered walkway between the garages
         Outline from data.buildings (kind roof), which the photo confirms. Height assumed 4.6 m. */
      {
        const wc = [[-164.98, -274.76], [-153.33, -275.56], [-168.18, -248.55], [-182.66, -222.24], [-193.98, -221.61], [-179.41, -248.32]];
        const dir = Math.atan2(26.44, -14.43);      // along the walkway; the roof ribs run across it
        tint(B.seam, '#f1f0ec'); cap(B.seam, wc, 5.0, 1.8, { dir });
        tint(B.paint, '#e4e2dc'); cap(B.paint, wc, 4.6, 1, { down: true }); walls(B.paint, wc, 4.6, 5.0, 2, 2);
        tint(B.metal, '#b9bcbe');
        for (const edge of [[wc[0], wc[5], wc[4]], [wc[1], wc[2], wc[3]]]) for (const p of kit.resample(edge, 7.4)) { const q = [p[0] + (-173.5 - p[0]) * 0.06, p[1] + (-248.4 - p[1]) * 0.03]; tube(B.metal, [q[0], 0, q[1]], [q[0], 4.6, q[1]], 0.16, 6); }
      }

      /* ================================================================== the utility yard east of the garage */
      {
        tint(B.concrete, '#cfc8b9');
        // Paved equipment court. The public road runs outside the fence,
        // with a recessed opening to the service yard between the walls.
        const court=[[-155,-362.5],[-140,-362.5],[-116.5,-322.5],[-125,-314],[-155,-314]];
        cap(tint(B.asphalt,'#adafac'),court,0.031,8);
        thickWall(B.concrete,[court[0],court[1],[-132,-349]],0,1.35,0.26,3);
        thickWall(B.concrete,[[-127.4,-341.2],...court.slice(2)],0,1.35,0.26,3);
        cap(tint(B.asphalt,'#888b90'),[[-137,-348],[-130,-336],[-121,-341],[-127,-352]],0.032,6);
        for(const [x,z] of [[-132,-349],[-127.4,-341.2]])
          cyl(tint(B.paint,'#efbc35'),x,0,z,0.16,0.16,1.55,8,{top:true});
        tint(B.office, '#ffffff'); walls(B.office, rectPts(-155.25, -342.25, -145.25, -330), 0, 5.6, 5, 5.6);
        cap(B.membrane, rectPts(-155.25, -342.25, -145.25, -330), 5.6, 24);
        tint(B.concrete, '#e3ded3'); thickWall(B.concrete, rectPts(-155.1, -342.1, -145.4, -330.15), 5.58, 6.0, 0.25, 3, { closed: true });
        tint(B.paint, '#8d9194'); box(B.paint, -151, 5.6, -336.4, 2.6, 1.3, 1.8); box(B.paint, -148.2, 5.6, -339.6, 1.2, 0.9, 1.2);
        footprints.push(rectPts(-155.25, -342.25, -145.25, -313.75));
        // three transformers under a steel roof (dark roof with three units on the photo)
        tint(B.seam, '#4b4f53'); box(B.seam, -150.25, 5.0, -321.6, 10.4, 0.25, 15.6, 0, 1.8, { bottom: true });
        tint(B.metal, '#5c6166'); for (const x of [-155, -145.5]) for (const z of [-329, -321.6, -314.2]) tube(B.metal, [x, 0, z], [x, 5, z], 0.12, 5);
        tint(B.paint, '#77807b'); for (const z of [-326.6, -321.6, -316.6]) { box(B.paint, -150.6, 0, z, 3.4, 2.7, 2.6); box(B.paint, -147.9, 0.4, z, 1.6, 1.9, 2.2); tint(B.paint, '#a9aaa6'); box(B.paint, -151.2, 2.7, z, 0.5, 0.8, 0.5); box(B.paint, -150, 2.7, z, 0.5, 0.8, 0.5); tint(B.paint, '#77807b'); }
        // loose equipment against the south wall: a blue tank, a container, generator sets, a dumpster
        tint(B.paint, '#3f78a8'); box(B.paint, -143, 0, -320, 2.2, 2.5, 5.6);
        tint(B.paint, '#d8d5cb'); box(B.paint, -139.6, 0, -319.6, 2.4, 2.6, 5);
        tint(B.paint, '#33373a'); box(B.paint, -134.4, 0, -318.4, 2.4, 2.3, 3.6); box(B.paint, -131.4, 0, -318.4, 2.4, 2.3, 3.6); box(B.paint, -127.6, 0, -317.4, 3.2, 2.0, 2);
        tint(B.paint, '#2f6f5a'); box(B.paint, -146, 0, -355, 4, 1.5, 2.4);
      }

      /* ================================================================== the central plant, its cooling towers and the tank
         Plant outline: data.buildings moved 1.2 m west and 1 m north to sit on the photo. Height 9.7 from the data
         (its shadow on the trees agrees to within a meter). */
      {
        const cp = [[-47.62, -259.52], [-35.69, -249.66], [-68.89, -209.41], [-83.8, -221.83], [-78.03, -228.82], [-79.47, -229.92], [-74.27, -236.13], [-72.83, -234.91], [-61.57, -248.55], [-63.21, -249.88], [-57.92, -256.2], [-56.38, -254.87], [-50.51, -261.96]].map((p) => [p[0] - 1.2, p[1] - 1.0]);
        footprints.push(cp);
        const along = Math.atan2(-39.5, 32), across = along + PI / 2;
        tint(B.concrete, '#c9c3b8'); walls(B.concrete, cp, 0, 1.4, 3, 3);
        tint(B.siding, '#c9c6ba'); walls(B.siding, cp, 1.4, 9.7, 1.6, 4.15, { vFrom: 1.4 });
        tint(B.seam, '#9a9ea0'); cap(B.seam, cp, 9.72, 1.8, { dir: across });
        tint(B.metal, '#8c9093'); thickWall(B.metal, kit.offset(cp, -0.12 * (Math.sign(area2(cp)) || 1), true), 9.6, 10.05, 0.2, 3, { closed: true });
        // louvers and roll-up doors on the yard side
        const sw = [-69.9, -210.5], ne = [-36.9, -250.7], ux = (ne[0] - sw[0]) / 52, uz = (ne[1] - sw[1]) / 52, ry = -Math.atan2(uz, ux);
        tint(B.paint, '#3d4246'); for (const d of [8, 20, 33, 44]) box(B.paint, sw[0] + ux * d + uz * 0.08, 0.2, sw[1] + uz * d - ux * 0.08, 4.2, 4.4, 0.16, ry);
        tint(B.paint, '#6c7175'); for (const d of [14, 27, 39]) box(B.paint, sw[0] + ux * d + uz * 0.08, 5.6, sw[1] + uz * d - ux * 0.08, 3.4, 2.2, 0.16, ry);
        // roof vents where the photo shows them
        tint(B.metal, '#b4b7b9');
        for (const [x, z] of [[-71, -246], [-62, -250.5], [-58, -240], [-66, -229.5], [-61, -223.5], [-66.5, -221], [-64, -219.5]]) { cyl(B.metal, x, 9.7, z, 0.42, 0.42, 1.3, 10); cyl(B.metal, x, 11.0, z, 0.7, 0.2, 0.3, 10, { top: true }); }
        tint(B.paint, '#7d8386'); box(B.paint, -77.5, 9.7, -228.5, 5, 1.1, 3, across); box(B.paint, -57.5, 9.7, -251, 2.4, 1.5, 2.4, across);

        // cooling towers: four cells in a row, fan centers measured on the photo. 8.6 m high from data.buildings
        const cells = [[-39.5, -270], [-33, -264.3], [-26.5, -258.5], [-20, -252.7]], ax = [0.746, 0.666], tr = -Math.atan2(ax[1], ax[0]);
        footprints.push([[-46.5, -269.5], [-38.5, -278.5], [-11.5, -254.5], [-19.5, -245.5]]);
        for (const [x, z] of cells) {
          tint(B.concrete, '#b8b3a9'); box(B.concrete, x, 0, z, 9.0, 1.6, 9.0, tr, 3);
          tint(B.siding, '#99a5ad'); box(B.siding, x, 1.6, z, 8.5, 5.4, 8.5, tr, 1.6, { top: tint(B.paint, '#8f999f') });
          tint(B.paint, '#30353a'); for (const k of [-1, 1]) box(B.paint, x - ax[1] * 4.3 * k, 1.9, z + ax[0] * 4.3 * k, 7.6, 2.6, 0.12, tr);   // air inlet louvers
          tint(B.paint, '#d4d1c7'); cyl(B.paint, x, 7.0, z, 3.45, 3.15, 1.6, 22); tint(B.paint, '#2a2d30'); cyl(B.paint, x, 7.0, z, 3.05, 3.05, 1.6, 22, { inside: true });
          const fb = B.fan.p.length / 3; for (const [dx, dz, u, v] of [[-3.1, -3.1, 0, 0], [3.1, -3.1, 1, 0], [3.1, 3.1, 1, 1], [-3.1, 3.1, 0, 1]]) vert(B.fan, x + dx, 8.1, z + dz, 0, 1, 0, u, v);
          B.fan.i.push(fb, fb + 2, fb + 1, fb, fb + 3, fb + 2);
          tint(B.metal, '#a9adaf'); for (const k of [-1, 1]) { tube(B.metal, [x + ax[0] * 3.9 * k, 7, z + ax[1] * 3.9 * k], [x + ax[0] * 3.9 * k, 8.1, z + ax[1] * 3.9 * k], 0.04, 4); }
        }
        tint(B.metal, '#a9adaf');
        const rail = [[-45.6, -268.6], [-39.2, -275.8], [-13.6, -253.2], [-20, -246]];
        for (const y of [7.55, 8.1]) for (let k = 0; k < 4; k++) tube(B.metal, [rail[k][0], y, rail[k][1]], [rail[(k + 1) % 4][0], y, rail[(k + 1) % 4][1]], 0.03, 4);
        // supply and return headers down the southwest side to the plant
        tint(B.metal, '#b7bbbd'); tube(B.metal, [-44.3, 2.2, -267.8], [-19.6, 2.2, -245.9], 0.45, 8); tube(B.metal, [-44.9, 3.6, -267.2], [-20.2, 3.6, -245.3], 0.35, 8);
        for (const [x, z] of cells) tube(B.metal, [x - 3.2, 2.2, z + 3.6], [x - 3.2, 6.4, z + 3.6], 0.3, 7);
        tube(B.metal, [-44.3, 2.2, -267.8], [-48.6, 2.2, -262.9], 0.45, 8); tube(B.metal, [-44.9, 3.6, -267.2], [-49.2, 3.6, -262.3], 0.35, 8);
        // the louvered screen along the northeast side (a long dark line on the photo)
        tint(B.siding, '#5c6368'); thickWall(B.siding, [[-39.1, -278.9], [-11.2, -254.2]], 0.4, 6.4, 0.25, 1.6);

        // the thermal storage tank: 13 m radius on the photo, eave shadow 14.5 m, shallow ribbed cone
        const tx = 4.5, tz = -222.5, TR = 13, TH = 14.5, rise = 2.1;
        footprints.push(Array.from({ length: 16 }, (_, k) => [tx + Math.cos(k * PI / 8) * TR, tz + Math.sin(k * PI / 8) * TR]));
        tint(B.seam, '#ecebe6'); cyl(B.seam, tx, 0, tz, TR, TR, TH, 56, { tu: 1.8, tv: 1.8 });
        tint(B.concrete, '#c4beb3'); cyl(B.concrete, tx, 0, tz, TR + 0.35, TR + 0.35, 0.5, 56, { tu: 3, tv: 3 }); disc(B.concrete, tx, 0.5, tz, TR, TR + 0.35, 56, 3);
        tint(B.metal, '#c9cccd'); cyl(B.metal, tx, TH - 0.2, tz, TR + 0.12, TR + 0.12, 0.35, 56);
        {
          tint(B.seam, '#e2e1dc');
          const seg = 56, base = B.seam.p.length / 3, nl = Math.hypot(TR, rise), r1 = 1.2;
          for (let i = 0; i <= seg; i++) { const a = (i / seg) * 2 * PI, c = Math.cos(a), s = Math.sin(a), u = (a * TR) / 1.8; vert(B.seam, tx + c * TR, TH, tz + s * TR, (c * rise) / nl, TR / nl, (s * rise) / nl, u, 0); vert(B.seam, tx + c * r1, TH + rise * (1 - r1 / TR), tz + s * r1, (c * rise) / nl, TR / nl, (s * rise) / nl, u, 6.4); }
          for (let i = 0; i < seg; i++) { const a = base + 2 * i; B.seam.i.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
        }
        tint(B.metal, '#b9bcbe'); cyl(B.metal, tx, TH + rise - 0.3, tz, 0.9, 0.9, 1.1, 12, { top: true });
        const py = TH + rise * (1 - 4 / TR);
        for (let k = 0; k < 18; k++) { const a0 = (k / 18) * 2 * PI, a1 = ((k + 1) / 18) * 2 * PI, A = [tx + Math.cos(a0) * 4, py, tz + Math.sin(a0) * 4], Bq = [tx + Math.cos(a1) * 4, py, tz + Math.sin(a1) * 4]; tube(B.metal, [A[0], py + 1.05, A[2]], [Bq[0], py + 1.05, Bq[2]], 0.03, 4); tube(B.metal, [A[0], py + 0.55, A[2]], [Bq[0], py + 0.55, Bq[2]], 0.02, 4); tube(B.metal, A, [A[0], py + 1.05, A[2]], 0.025, 4); }
        // the stair up the roof from the rim (north-northwest on the photo) and the caged ladder below it
        const sd = [-0.37, -0.93], sdn = [0.93, -0.37];
        for (const k of [-0.5, 0.5]) tube(B.metal, [tx + sd[0] * TR + sdn[0] * k, TH + 1.0, tz + sd[1] * TR + sdn[1] * k], [tx + sd[0] * 4 + sdn[0] * k, py + 1.0, tz + sd[1] * 4 + sdn[1] * k], 0.03, 4);
        quad(B.metal, [tx + sd[0] * TR - sdn[0] * 0.5, TH + 0.08, tz + sd[1] * TR - sdn[1] * 0.5], [tx + sd[0] * TR + sdn[0] * 0.5, TH + 0.08, tz + sd[1] * TR + sdn[1] * 0.5], [tx + sd[0] * 4 + sdn[0] * 0.5, py + 0.08, tz + sd[1] * 4 + sdn[1] * 0.5], [tx + sd[0] * 4 - sdn[0] * 0.5, py + 0.08, tz + sd[1] * 4 - sdn[1] * 0.5], [0, 1, 0]);
        box(B.metal, tx + sd[0] * (TR + 0.5), 2.4, tz + sd[1] * (TR + 0.5), 0.8, TH - 1.2, 0.8, Math.atan2(-sd[1], sd[0]), 1, { top: false });
        // small sheds and covered pads in the compound
        tint(B.paint, '#e2dfd6');
        for (const [x, z, sx, sz] of [[-35.6, -212.4, 3, 2.6], [-27, -212.2, 3.2, 4], [-22, -212, 3, 3], [-17.4, -211.6, 2.6, 2.6], [-12.4, -212, 2.6, 3.2], [-13, -216.2, 2.6, 2.6]]) { box(B.paint, x, 0, z, sx, 2.6, sz, 0, 1, { top: false }); tint(B.seam, '#eeeeea'); box(B.seam, x, 2.6, z, sx + 0.3, 0.12, sz + 0.3, 0, 1.8, { bottom: true }); tint(B.paint, '#e2dfd6'); }
        tint(B.seam, '#3a3e42');
        for (const [x, z] of [[-48.7, -223.6], [-45.2, -219.6], [-49.2, -217.8]]) { pyramid(B.seam, x, 2.7, z, 4.4, 4.4, 1.3, 0.7); for (const [dx, dz] of [[-1.9, 0], [0, 1.9], [1.9, 0], [0, -1.9]]) { const c = Math.cos(0.7 + PI / 4), s = Math.sin(0.7 + PI / 4); tube(B.metal, [x + dx * c + dz * s, 0, z - dx * s + dz * c], [x + dx * c + dz * s, 2.7, z - dx * s + dz * c], 0.06, 4); } }
      }

      /* ================================================================== buildings north of the service road */
      {
        // the diagonal metal building with the white roof: 17.1 by 6.4 m on the photo, 4.5 m shadow
        const ry = -Math.atan2(10.5, 13.5);
        tint(B.siding, '#d6d0c0'); box(B.siding, -5.6, 0, -273.6, 17.1, 4.3, 6.4, ry, 1.6, { top: false });
        tint(B.seam, '#eeede8'); gable(B.seam, -5.6, -273.6, 17.5, 6.9, 4.3, 4.9, ry, tint(B.paint, '#d6d0c0'));
        tint(B.paint, '#55595c'); box(B.paint, -5.6 + 0.61 * 3.26, 0.1, -273.6 + 0.79 * 3.26, 3.4, 3.2, 0.12, ry);
        footprints.push([[-14.5, -277], [-10, -281.5], [3.5, -271], [-1.5, -265]]);
        // the row of portable buildings (3 m shadows): [x0, x1, z0, z1, dark roof]
        for (const [x0, x1, z0, z1, dark] of [[3.5, 16, -317, -313, 0], [4, 21, -312, -307, 1], [4.5, 21.5, -306, -301, 1], [5, 22, -300.2, -297.7, 1], [5, 23, -297.4, -293.8, 0], [5, 23, -293.5, -289.5, 0], [5.5, 18.5, -285.6, -282, 1], [5.5, 18, -281, -276, 1]]) {
          const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, sx = x1 - x0, sz = z1 - z0;
          tint(B.portable, '#ffffff'); box(B.portable, cx, 0, cz, sx, 3.0, sz, 0, 6, { tv: 3, top: false });
          tint(B.seam, dark ? '#3c4044' : '#d9d7d0'); gable(B.seam, cx, cz, sx + 0.4, sz + 0.5, 3.0, 3.0 + sz * 0.12, 0, tint(B.paint, '#e2ddd0'));
          footprints.push(rectPts(x0, z0, x1, z1));
        }
        // the large flat-roofed building: two wings. North wing shadow 7 m; the south wing stands 0.8 m higher
        const north = rectPts(33.5, -296.5, 92, -277.5), south = rectPts(45, -277.5, 92.5, -251);
        footprints.push(north, south);
        tint(B.office, '#ffffff'); walls(B.office, north, 0, 7.2, 7.31, 3.6); walls(B.office, south, 0, 8.0, 7.31, 4.0);
        cap(B.membrane, north, 7.2, 26); cap(B.membrane, south, 8.0, 26, { u0: 1 });
        tint(B.concrete, '#ebe7de');
        thickWall(B.concrete, rectPts(33.7, -296.3, 91.8, -277.7), 7.18, 7.75, 0.3, 3, { closed: true }); thickWall(B.concrete, rectPts(45.2, -277.3, 92.3, -251.2), 7.98, 8.6, 0.3, 3, { closed: true });
        // the rooftop plant in its steel frame, twelve condensers in two rows (counted on the photo), two air handlers
        tint(B.metal, '#6e7377');
        for (const x of [65, 71.2, 77.5]) for (const z of [-278, -268]) tube(B.metal, [x, 8, z], [x, 10.4, z], 0.07, 5);
        for (const y of [9.2, 10.4]) { for (const z of [-278, -268]) tube(B.metal, [65, y, z], [77.5, y, z], 0.06, 5); for (const x of [65, 77.5]) tube(B.metal, [x, y, -278], [x, y, -268], 0.06, 5); }
        tint(B.paint, '#3c4145'); for (let k = 0; k < 6; k++) for (const z of [-276.6, -274.9]) box(B.paint, 67.4 + k * 1.62, 8, z, 1.2, 1.15, 1.2);
        tint(B.paint, '#9a9ea1'); box(B.paint, 68.6, 8, -271.2, 4.4, 2.1, 2.2); box(B.paint, 74.4, 8, -270.8, 3, 1.8, 2); box(B.paint, 66.6, 7.2, -283.4, 2.2, 1.9, 1.4);
        tint(B.metal, '#b3b6b8'); tube(B.metal, [70.8, 8.5, -272.4], [70.8, 8.5, -277.5], 0.25, 6);
        for (const x of [38, 46, 52, 58, 64, 70, 76, 84]) box(B.paint, x, 7.2, -285.5, 0.5, 0.45, 0.5);
        for (const [x, z] of [[64, -262], [64, -257.6], [72, -254.4], [79, -254.4], [84, -254.4], [87.5, -262.5], [52, -270], [57, -259]]) box(B.paint, x, 8, z, 0.6, 0.5, 0.6);
        // lower annexes and canopies
        tint(B.siding, '#cfd3d5'); box(B.siding, 41.5, 0, -258.75, 7, 4.3, 18.5, 0, 1.6, { top: false }); tint(B.seam, '#dfe2e3'); gable(B.seam, 41.5, -258.75, 18.9, 7.4, 4.3, 4.8, PI / 2, tint(B.paint, '#cfd3d5'));
        tint(B.office, '#f2efe8'); box(B.office, 97, 0, -255.1, 9, 4, 5.8, 0, 9, { tv: 4, top: tint(B.asphalt, '#5f6265') });
        tint(B.seam, '#eceae4'); box(B.seam, 97, 3.5, -249.2, 9, 0.2, 6.2, 0, 1.8, { bottom: true }); tint(B.metal, '#8c9093'); for (const x of [92.9, 101.1]) for (const z of [-251.8, -246.4]) tube(B.metal, [x, 0, z], [x, 3.5, z], 0.08, 5);
        tint(B.paint, '#3b3f43'); box(B.paint, 72, 3.1, -299.8, 3.4, 0.3, 6.6, 0, 1, { bottom: true }); for (const x of [70.6, 73.4]) tube(B.metal, [x, 0, -302.8], [x, 3.1, -302.8], 0.09, 5);
        footprints.push(rectPts(38, -268, 45, -249.5), rectPts(92.5, -258, 101.5, -246));
        // sheds, a pump house, stored trailers and the delivery trucks parked on its south side
        tint(B.paint, '#c9c5b8'); box(B.paint, 35.8, 0, -215, 2.9, 3.0, 4.1); box(B.paint, 90.7, 0, -243.1, 4.8, 3.0, 4.2); box(B.paint, 71.75, 0, -244.25, 2.5, 2.8, 5.5);
        tint(B.seam, '#6b6f72'); for (const [x, z, sx, sz] of [[35.8, -215, 3.3, 4.5], [90.7, -243.1, 5.2, 4.6], [71.75, -244.25, 2.9, 5.9]]) box(B.seam, x, 3.0 - (x > 71 && x < 72 ? 0.2 : 0), z, sx, 0.12, sz, 0, 1.8);
        tint(B.siding, '#a9aaa6'); for (const z of [-246.3, -243, -239.7]) box(B.siding, 36.6, 1.1, z, 8.2, 2.6, 2.5, 0, 1.6);
        tint(B.paint, '#2b2d2f'); for (const z of [-246.3, -243, -239.7]) { box(B.paint, 34, 0, z, 2.4, 1.1, 2.3); box(B.paint, 40.2, 0.9, z, 0.2, 0.25, 2.2); }
        tint(B.paint, '#5d7a95'); box(B.paint, 36.6, 0, -230.6, 8, 2.2, 3);
        const truck = (x, z, len, color) => { tint(B.paint, color); box(B.paint, x, 1.05, z - 1.1, 2.5, 2.55, len, 0); tint(B.paint, '#e9e8e3'); box(B.paint, x, 0.7, z + len / 2 + 0.1, 2.3, 1.9, 2.1, 0); tint(B.paint, '#1c2228'); box(B.paint, x, 1.55, z + len / 2 + 1.12, 2.1, 0.8, 0.1, 0); tint(B.paint, '#17181a'); for (const dz of [-len / 2 + 0.6, len / 2 + 0.3]) for (const dx of [-1.05, 1.05]) box(B.paint, x + dx, 0, z + dz - 0.5, 0.3, 0.95, 0.95, 0); };
        truck(47, -243.2, 5.8, '#eeede8'); truck(53.5, -243.4, 5.4, '#d9d2bf'); truck(61.5, -243.6, 5.6, '#cfc7b2'); truck(61.5, -224.4, 9.4, '#dedcd5');
      }

      /* ================================================================== the elevated roadways */
      // One texture atlas and one batch for all lettered pickup bays,
      // baggage claim markers and overhead driver directions.
      function dressCurbs(profile){
        const {deck,stops}=profile;
        const navy='#093251', aqua='#36c7be', white='#fffdf4', charcoal='#313d46';
        const atlas=kit.canvasTexture(1024,1024,g=>{
          g.fillStyle=navy; g.fillRect(0,0,1024,1024);
          const text=(value,x,y,size,color=white)=>{
            g.font='bold '+size+'px Arial, sans-serif';g.textAlign='center';
            g.textBaseline='middle';g.fillStyle=color;g.fillText(value,x,y);
          };
          for(let i=0;i<12;i++){
            const x=i%4*256,y=Math.floor(i/4)*256;
            g.fillStyle=aqua;g.fillRect(x+6,y+6,244,14);
            text('PICKUP',x+128,y+54,32,aqua);
            text(String.fromCharCode(65+i),x+128,y+161,179);
          }
          g.fillStyle=aqua;g.fillRect(5,772,1014,9);
          text('Arrivals',264,843,112);
          text('Passenger pickup',711,842,46);
          text('→',963,838,83,aqua);
          text('Baggage claim',286,967,63);
          text('Airport exit',754,967,64);
          text('↑',963,957,84,aqua);
          g.strokeStyle=white;g.lineWidth=7;
          g.strokeRect(25,945,65,42); g.strokeRect(46,931,24,13);
          g.fillStyle=aqua;g.fillRect(505,912,8,103);
        });
        const signs=bucket(new THREE.MeshBasicMaterial({map:atlas,toneMapped:false}),{cast:false,receive:false});
        const panel=(x,y,z,dx,dz,h,u,v,w,ht,batch=signs)=>{
          const l=(u+4)/1024,r=(u+w-4)/1024,top=1-(v+4)/1024,btm=1-(v+ht-4)/1024;
          quad(batch,[x-dx/2,y,z-dz/2],[x+dx/2,y,z+dz/2],[x+dx/2,y+h,z+dz/2],[x-dx/2,y+h,z-dz/2],
            [-dz,0,dx],[[l,btm],[r,btm],[r,top],[l,top]]);
        };
        const edge=kit.offset(deck.pts,-9.5);
        const slab=(x,y,z,w,h,d,color,ry=0)=>box(tint(B.paint,color),x,y,z,w,h,d,ry,1,{bottom:true});
        const bar=(x,y,z,r,h,color)=>cyl(tint(B.paint,color),x,y,z,r,r,h,9,{top:true});
        // Waiting passengers with roller bags. Batch the silhouettes into
        // the existing paint mesh, keeping the boarding strip clear.
        const rng=kit.rand(387);
        const passenger=(x,z,floor=0.15)=>{
          const color=palette=>palette[Math.floor(rng()*palette.length)];
          const skin=color(['#794632','#db9c70','#ad6649','#efc299','#814936']);
          const hair=color(['#332c2b','#241e1e','#634430','#c6a273']);
          const coat=color(['#174d66','#ab4f36','#ab7d46','#2f4a3b','#865569','#4c6383','#eee4c4']);
          const pants=color(['#2d3540','#2e465b','#5e5548']), h=0.92+rng()*0.16;
          const pos=(dx,y,dz)=>[x+dx*h,floor+y*h,z+dz*h];
          const limb=(a,b,r,s,color)=>tube(tint(B.paint,color),pos(...a),pos(...b),r*h,7,s*h);
          for(const side of [-1,1]){
            const d=side*0.105, stride=side*0.07;
            slab(x+d*h,floor,z+stride-0.06,0.125*h,0.11,0.26*h,charcoal);
            limb([d,0.08,stride],[d,0.49,stride/2],0.065,0.082,pants);
            limb([d,0.49,stride/2],[side*0.09,0.93,0],0.082,0.105,pants);
            limb([side*0.17,1.38,0],[side*0.25,1.1,-0.02],0.083,0.061,coat);
            limb([side*0.25,1.1,-0.02],[side*0.26,0.86,-0.1],0.061,0.045,coat);
            limb([side*0.26,0.86,-0.1],[side*0.26,0.75,-0.12],0.048,0.036,skin);
          }
          limb([0,0.85,0],[0,1.36,0],0.185,0.206,coat);
          limb([0,1.36,0],[0,1.45,0],0.206,0.075,coat);
          limb([0,1.44,0],[0,1.53,0],0.064,0.068,skin);
          limb([0,1.50,-0.02],[0,1.67,-0.02],0.076,0.115,skin);
          limb([0,1.65,-0.01],[0,1.74,0],0.118,0.089,hair);
          limb([0,1.74,0],[0,1.77,0],0.089,0.001,hair);
          const bx=x+0.48, bz=z-0.12;
          if(rng()<0.72) {
            slab(bx,floor+0.05,bz,0.36,0.53,0.26,color(['#bb7543','#9f3034','#335864','#30363a']));
            for(const dx of [-0.115,0.115]){
              bar(bx+dx,floor,bz,0.039,0.065,charcoal);
              bar(bx+dx,floor+0.58,bz,0.012,0.34,'#a1a4aa');
            }
            slab(bx,floor+0.91,bz,0.27,0.04,0.038,charcoal);
          }
        };
        for(const {x,from,to} of access.crossings){
          passenger(x+1.9,from+9,6.31);
          passenger(x-2.29,to-4,6.1);
          passenger(x+1.85,to+1.4,6);
        }
        const start=stops[0]-4,end=stops.at(-1)+3;
        const line=(off,y,h,w,color)=>{
          const rail=kit.offset(deck.pts,off);
          let first=start;
          if(y>=5.8) for(const i of parking.crossings){
            thickWall(tint(B.paint,color),rail.slice(first,i),y,y+h,w,1);
            first=i+1;
          }
          thickWall(tint(B.paint,color),rail.slice(first,end+1),y,y+h,w,1);
        };
        line(-9.46,0.025,0.138,0.16,'#ffb727');
        line(-10.03,0.15,0.009,0.48,'#e4b556');
        // Paired suspended LED runs, cable conduits and joint lines.
        for(const off of [-13,-6.6,0,6.6]){
          line(off,4.39,0.16,0.24,charcoal);
          line(off+0.42,4.46,0.085,0.065,'#89949a');
        }
        for(let i=start;i<end;i+=2){
          const [x,z]=deck.pts[i],q=deck.pts[i+1], ry=-Math.atan2(q[1]-z,q[0]-x);
          for(const off of [-13,-6.6,0,6.6]){
            const cx=x+3*Math.cos(ry)-off*Math.sin(ry),cz=z-3*Math.sin(ry)-off*Math.cos(ry);
            box(B.lamp,cx,4.35,cz,3.7,0.055,0.19,ry,1,{bottom:true});
          }
          slab(x,4.51,z+2,0.045,0.04,23,'#726f67',ry);
        }
        for(const [j,i] of stops.entries()){
          const [cx,cz]=deck.pts[i], [x,z]=edge[i], xc=x+0.022, zc=z+1;
          const u=j%4*256,v=Math.floor(j/4)*256;
          // Letter the column on every approach.
          slab(xc,0.15,zc,1.36,0.58,1.36,charcoal);
          slab(xc,1.65,zc,1.38,1.47,1.38,navy);
          slab(xc,1.55,zc,1.39,0.1,1.39,aqua);
          panel(xc,1.69,zc-0.696,-1.37,0,1.39,u,v,256,256);
          panel(xc-0.696,1.69,zc,0,1.37,1.39,u,v,256,256);
          panel(xc+0.696,1.69,zc,0,-1.37,1.39,u,v,256,256);
          panel(xc,1.69,zc+0.696,1.37,0,1.39,u,v,256,256);
          // Leave the drop kerbs and boarding gaps between bollards clear.
          for(const dx of [-9,-5,-2,2,5,9]){
            const X=x+dx,Z=z+0.89-dx*0.022;
            bar(X,0.15,Z,0.115,0.93,'#63757e');
            bar(X,0.87,Z,0.12,0.11,'#ffe17c');
            bar(X,1.08,Z,0.116,0.04,charcoal);
          }
          if(j%3===1){
            const xx=cx-6;
            for(const dz of [-2.6,2.6]) bar(xx,3.74,cz+dz,0.04,0.82,charcoal);
            slab(xx,2.94,cz,0.16,0.87,6.8,charcoal);
            panel(xx-0.085,2.96,cz,0,6.75,0.83,0,768,1024,128);
            slab(xx,2.94,cz-5.9,0.16,0.87,3.4,charcoal);
            bar(xx,3.74,cz-5.9,0.04,0.82,charcoal);
            panel(xx-0.085,2.96,cz-5.9,0,3.35,0.83,512,896,512,128);
          }
          if(j===11) continue;
          // Luggage benches, waste bins and wayfinding along the sidewalk.
          const bx=x+7,bz=z+4.3;
          passenger(x+3.25+rng(),z+1.98+rng()*0.68);
          if(j%3!==0) passenger(x+11+rng()*2,z+2.55);
          if(j%2) passenger(x+16,z+3.25);
          for(const dx of [-1,1]) slab(bx+dx,0.15,bz,0.11,0.46,0.54,charcoal);
          for(let k=0;k<4;k++) slab(bx,0.59,bz-0.26+k*0.15,2.65,0.07,0.13,'#bd8761');
          for(const dx of [-1.24,0,1.24]) slab(bx+dx,0.53,bz+0.3,0.06,0.65,0.06,charcoal);
          for(let k=0;k<3;k++) slab(bx,0.77+k*0.14,bz+0.29,2.65,0.11,0.06,'#bb8356');
          bar(bx+2.3,0.15,bz,0.32,0.88,'#425159');
          bar(bx+2.3,1.03,bz,0.345,0.11,'#1f2a31');
          if(j%2===1 && j<10){
            slab(bx,3.08,bz+3,3.44,0.87,0.14,navy);
            for(const dx of [-1.32,1.32]) bar(bx+dx,3.95,bz+3,0.035,0.62,charcoal);
            panel(bx,3.1,bz+2.925,-3.4,0,0.83,0,896,505,128);
          }
        }
        // Like the AUS digital curb displays, put the airline above a black
        // stopping restriction. One texture for all eight two-sided screens.
        const displays=kit.canvasTexture(1024,1024,g=>{
          const label=(s,x,y,size,c,max=475)=>{
            g.fillStyle=c; g.textAlign='center'; g.textBaseline='middle';
            g.font='bold '+size+'px Arial, sans-serif';
            g.fillText(s,x,y,max);
          };
          const triangle=(color,x,y,r)=>{
            g.fillStyle=color; g.beginPath(); g.moveTo(x,y-r);
            g.lineTo(x+r,y+r); g.lineTo(x-r,y+r); g.fill();
          };
          for(const [j,{names}] of dropoffs.entries()){
            g.save(); g.translate(j%2*512,Math.floor(j/2)*224); g.scale(1,0.875);
            g.fillStyle='#090e16';g.fillRect(0,0,512,256);
            const name=names[0], main=names.length===1;
            const bg={United:'#0136a1',Southwest:'#304cb5',American:'#f6fafb',Delta:'#0c2246'};
            g.fillStyle=main?bg[name]:navy; g.fillRect(8,8,496,172);
            if(!main){
              label(j<4?'WEST  TICKETING':'EAST  TICKETING',256,37,28,'#72eee4');
              label(names.slice(0,2).join('   ·   '),256,91,42,white);
              label(names.slice(2).join('   ·   '),256,142,42,white);
            }else if(name==='Delta'){
              triangle('#e41940',102,85,39); triangle(bg.Delta,102,139,26);
              label('D E L T A',300,92,61,white);
            }else if(name==='American'){
              label(name,218,94,77,'#30455d');
              for(const [k,c] of ['#1775ad','#cdd4db','#d12b34'].entries()){
                g.fillStyle=c; g.beginPath();g.moveTo(397+k*18,37+k*36);
                g.lineTo(432+k*18,37+k*36);g.lineTo(451+k*18,70+k*36);
                g.lineTo(416+k*18,70+k*36);g.fill();
              }
            }else if(name==='Southwest'){
              label(name,226,76,72,white,389);
              for(const [k,c] of ['#ffc636','#ff8533','#e72a36'].entries()){
                g.fillStyle=c;g.fillRect(434+k*5,52+k*14,44-k*10,13);
              }
              label('Curbside check-in',256,141,34,white);
            }else{
              label('UNITED',200,94,81,white);
              g.strokeStyle=white;g.lineWidth=4;
              for(const r of [18,46]){
                g.beginPath();g.ellipse(421,93,r,46,0,0,2*PI);g.stroke();
                g.beginPath();g.ellipse(421,93,46,r,0,0,2*PI);g.stroke();
              }
            }
            label(j%2?'NO  STANDING':'NO  WAITING',256,220,43,white);
            g.restore();
          }
          g.fillStyle=navy; g.fillRect(0,896,1024,128);
          label('Departures',311,964,83,white,488);
          label('Ticketing',779,964,68,white,340);
          label('↑',971,954,76,aqua);
          g.fillStyle=aqua;g.fillRect(580,918,6,84);
        });
        const screens=bucket(new THREE.MeshBasicMaterial({map:displays,toneMapped:false}),{cast:false,receive:false});
        line(-9.46,5.855,0.16,0.15,'#ffc132');
        line(-10,6.003,0.012,0.44,'#e4b556');
        for(const [j,{x,edge:z}] of dropoffs.entries()){
          const angle=0.94, sin=Math.sin(angle),cos=Math.cos(angle), center=z+0.16;
          const frame='#171e25', steel='#83929a';
          // Inside a canopy bay, rotate the screen toward approaching cars.
          slab(x,8.82,center,4.24,2.16,0.21,frame,angle);
          for(const side of [-1,1]){
            const mount=x+side*1.42*cos;
            slab(mount,11.51,z+1.04,0.16,0.16,4.52,steel);
            bar(mount,10.94,center-side*1.42*sin,0.055,0.66,frame);
            const dx=side*cos*4.14,dz=-side*sin*4.14;
            panel(x+side*sin*0.111,8.87,center+side*cos*0.111,dx,dz,2.06,
              j%2*512,Math.floor(j/2)*224,512,224,screens);
          }
          // Match the door portals to the slight angle of the north facade.
          const dz=-49.5-(x+323.3)*5.2/209.6-1.15;
          slab(x,6,dz+0.5,5.5,3.47,1.45,'#455862',0.025);
          slab(x,6,dz-0.25,5.26,2.83,0.14,'#284251',0.025);
          for(const dx of [-2.56,-1.3,0,1.3,2.56])
            slab(x+dx,6,dz-0.35-dx*0.025,0.09,2.89,0.12,steel);
          slab(x,7.13,dz-0.34,5.27,0.09,0.04,white,0.025);
          slab(x,8.91,dz-0.48,5.65,0.62,0.86,navy,0.025);
          slab(x,8.86,dz-0.48,5.66,0.055,0.87,aqua,0.025);
          panel(x,8.93,dz-0.919,-5.53,0.138,0.58,0,896,1024,128,screens);
          const passengerZ=z+4.65;
          passenger(x-2.94,passengerZ,6);
          passenger(x-1.92,passengerZ+0.25,6);
          passenger(x+2.2,passengerZ+1.8,6);
          if(j%2)passenger(x+3.45,passengerZ+1.3,6);
          for(const dx of [-2.8,-1.5,1.5,2.8]){
            bar(x+dx,6,z+1.06,0.12,0.96,steel);
            bar(x+dx,6.78,z+1.06,0.125,0.085,'#ffe060');
            bar(x+dx,6.96,z+1.06,0.124,0.055,charcoal);
          }
          // Check-in desks and a short queue under the main airline signs.
          if(dropoffs[j].names.length===1){
            const cz=z+7.45;
            slab(x,6,cz,3.75,1.08,1.14,navy);
            slab(x,7.08,cz,3.85,0.09,1.22,steel);
            slab(x,6.88,cz-0.58,3.76,0.085,0.06,aqua);
            for(const dx of [-1,1]){
              bar(x+dx,7.16,cz,0.06,0.32,steel);
              slab(x+dx,7.35,cz,0.58,0.38,0.09,frame);
              for(const off of [0,2.1,4.2]){
                bar(x+dx,6,cz-1-off,0.19,0.045,frame);
                bar(x+dx,6,cz-1-off,0.035,0.94,steel);
              }
              slab(x+dx,6.85,cz-3.1,0.035,0.08,4.2,navy);
            }
            passenger(x+0.1,cz-1.55,6);
            passenger(x-0.36,cz-3.4,6);
          }
        }
      }
      const pierSpots = [];
      const lower=arrivalProfile(kit,ctx.field.roads);
      const boulevard=lower.deck;
      dressCurbs(lower);
      /* a deck along a centerline: pts [x, z], width and top height per point. Returns its two edges */
      function viaduct(pts, widths, tops, o = {}) {
        const nrm = kit.offset(pts, 1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), depth = o.depth || 1.3;
        const Lp = pts.map((p, i) => [p[0] + (nrm[i][0] * widths[i]) / 2, p[1] + (nrm[i][1] * widths[i]) / 2]), Rp = pts.map((p, i) => [p[0] - (nrm[i][0] * widths[i]) / 2, p[1] - (nrm[i][1] * widths[i]) / 2]);
        // The two flat fork surfaces meet on one edge. Avoid drawing
        // duplicate asphalt and a concrete seam across the through lane.
        if(o.down){
          for(let i=0;i<=10;i++)Lp[i][1]=o.spiral.hz-7;
          Lp[0]=Rp[0].slice();
        }
        let run = 0;
        for (let i = 0; i < pts.length - 1; i++) {
          const j = i + 1, len = kit.dist(pts[i], pts[j]), v0 = run / 10, v1 = (run + len) / 10; run += len;
          // Match the asphalt at the foot of the concrete ramp.
          tint(B.asphalt,o.road || '#8e9091');
          if(!o.spiral && i>pts.length-17){
            const t=smooth((i-pts.length+17)/14), dark=lin('#83868b');
            B.asphalt.tint=B.asphalt.tint.map((v,j)=>v+t*(dark[j]-v));
          }
          quad(B.asphalt, [Lp[i][0], tops[i], Lp[i][1]], [Rp[i][0], tops[i], Rp[i][1]], [Rp[j][0], tops[j], Rp[j][1]], [Lp[j][0], tops[j], Lp[j][1]], [0, 1, 0], [[0, v0], [widths[i] / 10, v0], [widths[j] / 10, v1], [0, v1]]);
          tint(B.concrete, '#b9b3a8');
          const a = Math.max(0, tops[i] - depth), c = Math.max(0, tops[j] - depth);
          if (tops[i] > depth || tops[j] > depth) quad(B.concrete, [Lp[i][0], a, Lp[i][1]], [Rp[i][0], a, Rp[i][1]], [Rp[j][0], c, Rp[j][1]], [Lp[j][0], c, Lp[j][1]], [0, -1, 0], [[0, v0 * 3], [widths[i] / 3, v0 * 3], [widths[j] / 3, v1 * 3], [0, v1 * 3]]);
        }
        tint(B.concrete, '#ddd8ce');
        const solid = tops.map((t) => (t < (o.wallBelow || 0) ? 0 : Math.max(0, t - depth)));      // low parts stand on retaining walls
        for (const [edge, s] of [[Lp, 1], [Rp, -1]]) {
          const fascia=(a,b)=>thickWall(B.concrete,kit.offset(edge.slice(a,b),-0.2*s),
            solid.slice(a,b),tops.slice(a,b).map(t=>t+0.02),0.06,3);
          if(o.down && s>0)fascia(10);
          else if(o.spiral && !o.down && s<0){
            fascia(0,o.spiral.bottom+1);
            fascia(o.spiral.bottom+11);
          }else fascia(0);
          // The drop-off curb opens onto a sidewalk instead of a barrier.
          const rail = (start,end) => {
            const heights = tops.slice(start,end);
            const line=kit.offset(edge.slice(start,end), -0.22*s);
            thickWall(B.concrete,line,heights.map(t=>t-0.05),heights.map(t=>t+0.86),0.36,3);
            if(o.curb){
              const steel=tint(B.metal,'#a9b5be');
              for(const h of [0.98,1.21])
                thickWall(steel,line,heights.map(t=>t+h),heights.map(t=>t+h+0.085),0.105,2);
              line.forEach(([x,z],i)=>box(steel,x,heights[i]+0.84,z,0.1,0.46,0.1,0,1));
            }
          };
          if(o.spiral){
            const {well,landing,bend,entry,bottom,lower}=o.spiral;
            if(o.down){
              rail(s>0?11:0,lower.end+5);
            }else{
              rail(well,landing+1);
              if(s>0)rail(bend,pts.length);
              else{
                rail(entry-1,bottom+1);
                rail(bottom+12,pts.length);
              }
            }
          } else if (s < 0 && o.curb) {
            rail(0,o.curb[0]+1);
            rail(o.curb[1],pts.length);
          } else if (o.curb) {
            let start=0;
            for(const i of parking.crossings){ rail(start,i); start=i+1; }
            rail(start,pts.length);
          } else rail(0,pts.length);
        }
        return { L: Lp, R: Rp, nrm };
      }
      function pier(x, z, top, across, w) {         // a column pair under a cap beam, or one column for a narrow deck
        tint(B.concrete, '#cfc9be');
        const ry = -Math.atan2(across[1], across[0]);
        // Place the supports in the median and on the sidewalk, clear of
        // the lower pickup lanes. Keep the beam above the arrivals canopy.
        const wide = w > 12, depth = wide ? 0.55 : 1.3;
        box(B.concrete, x, top-depth, z, wide ? w+3.8 : w*0.82, depth, 1.7, ry, 3, { bottom: true });
        for (const k of wide ? [innerPier(x,w), outerPier(x,w)] : [0]) {
          cyl(B.concrete, x+across[0]*k, 0, z+across[1]*k, 0.65, 0.65, top-depth, 14, { tu: 3, tv: 3 });
        }
        pierSpots.push([x, z]);
      }
      {
        for (const garageExit of [false,true]) {
          const {pts,widths,tops,lead} = garageExit ? roadProfile(kit,true) : boulevard;
          const first = pts.findIndex(p=>p[0]>=-582), last = pts.findIndex(p=>p[0]>=-273);
          const v = viaduct(pts,widths,tops,{ wallBelow:4.2, road:garageExit ? '#777b80' : '#dcd8cf', curb:garageExit ? null : [first,last] });
          footprints.push(v.L.concat(v.R.slice().reverse()));
          if (!garageExit) {
            // Pave the return into the existing service aisle. Keep the
            // security fence on the perimeter side, clear of the turn.
            const service=AUS.westDrive.concat(AUS.westAisle.slice(0,-1).reverse());
            const drive=kit.offset(service,3.45).concat(kit.offset(service,-3.45).reverse());
            footprints.push(drive);
            cap(tint(B.asphalt,'#929599'),drive,0.023,10);
            thickWall(tint(B.concrete,'#ebe7df'),AUS.westFence,0,0.22,0.3,3);
            // Extend the concourse to the curb and support the canopy posts.
            const walk = v.R.slice(first,last+1).concat([[-269,-64],[-274,-60.5],[-304,-60.5],[-324.5,-59],[-325,-49],
              [-532.9,-44],[-533,-50.4],[-583,-49.4]]);
            tint(B.concrete,'#d3cec4');
            cap(B.concrete,walk,6,3);
            walls(B.concrete,walk,4.55,6,3,3);
            cap(B.concrete,walk,4.55,3,{down:true});
            cap(B.concrete,walk,0.15,3);
            walls(B.concrete,walk,0,0.15,3,3);
            // Only the entry needs a filler strip. The exit is a marked
            // street that merges into Presidential Boulevard at grade.
            tint(B.asphalt,'#b0b0ae');
            for(let k=0;k<lower.pts.length-1;k++){
              const x=lower.pts[k][0];
              if(x< -641 || x> -574) continue;
              const w=4.15;
              const corners=[lower.xy(k,w),lower.xy(k,-w),lower.xy(k+1,-w),lower.xy(k+1,w)];
              quad(B.asphalt,...corners.map(([x,z])=>[x,0.028,z]),[0,1,0],corners.map(([x,z])=>[x/10,z/10]));
            }
          }
          // Markings share the same cross sections as the pavement so that
          // lines follow the bends, the changing width and both inclines.
          const point = (i,t) => [v.L[i][0]+(v.R[i][0]-v.L[i][0])*t,tops[i]+0.018,v.L[i][1]+(v.R[i][1]-v.L[i][1])*t];
          let spacing = lead;
          for (let i=1;i<pts.length;i++) {
            const j=i-1;
            const stripe = (a,b,color) => {
              tint(B.paint,color);
              const u=0.075/widths[j], w=0.075/widths[i];
              const corners = [point(j,a-u),point(j,a+u),point(i,b+w),point(i,b-w)];
              if(garageExit || !parking.crossings.some(k=>i===k || j===k))
                quad(B.paint,...corners,[0,1,0]);
              if (!garageExit && i > first && i <= lower.exitStart) {
                const stripePoint=(k,t)=>{
                  const off=(0.5-t)*widths[k]-(t<0.1 ? lower.inset(pts[k][0]) : 0);
                  const [x,z]=lower.curb(k,off);
                  return [x,0.04,z];
                };
                if(a!==0.25 || pts[i][0]<-321)
                  quad(B.paint,stripePoint(j,a-u),stripePoint(j,a+u),stripePoint(i,b+w),stripePoint(i,b-w),[0,1,0]);
              }
            };
            stripe(0.65/widths[j],0.65/widths[i],'#f1c24e');
            stripe(1-0.65/widths[j],1-0.65/widths[i],'#f6f4e9');
            // Split the through lanes from the curb lanes around the bend.
            // Use the same cross sections as the vehicles and deck.
            const split = !garageExit && pts[i][0] > -646 && i < first;
            if (split) {
              stripe(0.445,0.445,'#faf9ef');
              stripe(0.555,0.555,'#faf9ef');
              if (i%2===0) {
                // Each chevron is 1 m long even where the bend is resampled.
                const mark = (t,metres) => {
                  const a=point(j,t), b=point(i,t);
                  const f=Math.min(1,metres/kit.dist(pts[j],pts[i]));
                  return a.map((v,k)=>v+(b[k]-v)*f);
                };
                tint(B.paint,'#faf9ef');
                for (const edge of [0.445,0.555])
                  quad(B.paint,mark(edge,0),mark(edge,0.26),mark(0.5,1.24),mark(0.5,0.98),[0,1,0]);
              }
            }
            if (i%3===1) {
              if (!split && (!garageExit || widths[i]>8)) stripe(0.5,0.5,'#f6f4e9');
              if (widths[i]>14) for (const t of [0.25,0.75]) stripe(t,t,'#f6f4e9');
            }
            spacing += kit.dist(pts[i],pts[j]);
            if (garageExit ? spacing<22 || tops[i]<4.2 : !lower.piers.includes(i)) continue;
            if (garageExit && pts[i][0]>-52 && pts[i][0]<-16) continue;
            const n = v.nrm[i], len = Math.hypot(...n);
            pier(...pts[i],tops[i]-1.3,[n[0]/len,n[1]/len],widths[i]);
            spacing = 0;
          }
        }

      }

      // The small private surface lot east of Red was missing its asphalt.
      // Use the same stall corners for the striping, wheel stops and cars.
      function garageDetails(){
        const steel='#6c7c83', cream='#ece9dc', yellow='#f2b534', white='#fffbed';
        const slab=(x,y,z,w,h,d,color,ry=0)=>box(tint(B.paint,color),x,y,z,w,h,d,ry,1,{bottom:true});
        const post=(x,y,z,r,h,color)=>cyl(tint(B.paint,color),x,y,z,r,r,h,8,{top:true});
        const stroke=(a,b,y,width,color)=>slab((a[0]+b[0])/2,y,(a[1]+b[1])/2,kit.dist(a,b),0.008,width,color,-Math.atan2(b[1]-a[1],b[0]-a[0]));
        const face=(a,b,c,d,color)=>quad(tint(B.paint,color),a,b,c,d,[0,1,0]);
        const signs=kit.canvasTexture(1024,1024,g=>{
          const entries=[['P   RED GARAGE','#af2f30'],['P   BLUE GARAGE','#164b94'],
            ['↑   Departures','#0c3954'],['↑   Terminal','#0c3954'],
            ['Airport exit   ↑','#16654d'],['↑   Red Garage','#af2f30'],
            ['↑   Blue Garage','#164b94'],['3    Short Term','#af2f30'],
            ['↑   Airport Exit','#16654d'],['↱   Local Exit','#205661'],
            ['Rental Cars','#205661'],['Exit   ↑','#16654d'],
            ['Rental Return','#205661'],['P   BLUE EXIT','#164b94'],
            ['↑   Return','#205661'],['↑   Garage Exit','#16654d']];
          for(const [i,[label,color]] of entries.entries()){
            const x=i%2*512,z=Math.floor(i/2)*128;
            g.fillStyle=color;g.fillRect(x,z,512,128);
            g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';
            g.font='bold 58px Arial';g.fillText(label,x+256,z+66,466);
          }
        });
        const art=bucket(new THREE.MeshBasicMaterial({map:signs,toneMapped:false}),{cast:false});
        function panel(x,y,z,angle,id,w=4.4,frame=true){
          const dx=w*Math.cos(angle)/2,dz=-w*Math.sin(angle)/2,h=w/4;
          const X=x+0.111*Math.sin(angle),Z=z+0.111*Math.cos(angle);
          const u=id%2*0.5,v=1-Math.floor(id/2)*0.125;
          if(frame)slab(x,y-0.05,z,w+0.1,h+0.1,0.21,'#27323b',angle);
          quad(art,[X-dx,y,Z-dz],[X+dx,y,Z+dz],[X+dx,y+h,Z+dz],[X-dx,y+h,Z-dz],
            [-dz,0,dx],[[u+0.005,v-0.121],[u+0.495,v-0.121],[u+0.495,v-0.01],[u+0.005,v-0.01]]);
        }
        const signBridge=(x,z,angle,id,y,width)=>{
          for(const s of [-1,1]) {
            const a=x+Math.cos(angle)*s*width,b=z-Math.sin(angle)*s*width;
            post(a,y,b,0.11,4.1,steel);
            post(a,y,b,0.19,0.83,yellow);
          }
          slab(x,y+4.07,z,width*2+0.24,0.18,0.25,steel,angle);
          panel(x,y+2.9,z,angle,id);
        };

        cap(tint(B.asphalt,'#888b8f'),parking.lot,0.038,9);
        for(const [j,a] of parking.lot.entries()){
          const b=parking.lot[(j+1)%parking.lot.length];
          if(j===4){
            // Keep just the width of the driveway open.
            thickWall(tint(B.concrete,'#e1dccf'),[[-198.4,-178.03],b],0,0.18,0.28,3);
            continue;
          }
          thickWall(tint(B.concrete,'#e1dccf'),[a,b],0,0.18,0.28,3);
        }
        const rng=kit.rand(1043);
        for(const {p:[x,z],quad:q,yaw,side} of access.stalls){
          for(const j of [0,2,3])stroke(q[j],q[(j+3)%4],0.054,0.105,white);
          const [u,v]=[-Math.sin(yaw)*side,Math.cos(yaw)*side];
          slab(x+u*2.27,0.055,z+v*2.27,1.76,0.13,0.19,cream,-yaw);
          if(rng()<0.78 && AUS.fleet?.ready)
            AUS.fleet.park(x,0.047,z,-yaw+(rng()<0.7?-side:side)*PI/2,{kind:'car',rng,stall:[5.4,2.4]});
        }
        // Curb islands separate the backs of opposing stalls and protect
        // the turning heads. Keep planted beds away from the driving aisle.
        for(const island of [
          [[-236,-193],[-223,-187],[-231,-177],[-234,-180]],
          [[-258,-217.8],[-246,-217.8],[-250,-212],[-258,-211]],
          [[-240,-164],[-236,-170],[-225,-160],[-227,-155]]
        ]){
          cap(tint(B.paint,'#637348'),island,0.17,4);
          thickWall(tint(B.concrete,'#ddd9cf'),island,0.04,0.22,0.29,3,{closed:true});
        }
        // End the two-way aisle at the shoulder, flaring both corners
        // onto the outside lane. The stop bar is only on the exit half.
        const mouth=(d,w)=>[-183.8-0.868*d+0.496*w,-177-0.496*d-0.868*w];
        const turn=kit.fillet([[-249,-189],[-249,-207],[-241,-208],[-215,-195],[-204,-188.8],mouth(9,0)],5,1);
        const branch=[[-204.2,-188.8],[-224.7,-164.8]];
        for(const path of [turn,branch]){
          const a=kit.offset(path,3.55),b=kit.offset(path,-3.55);
          cap(tint(B.asphalt,'#85888a'),a.concat(b.reverse()),0.042,9);
        }
        const apron=[mouth(10,-3.55),mouth(8,-3.9),mouth(6.5,-4.8),mouth(5,-6.5),
          mouth(4,6.5),mouth(5,4.8),mouth(6.5,3.9),mouth(10,3.55)];
        cap(tint(B.asphalt,'#85888a'),apron,0.043,9);
        stroke(mouth(17,0),mouth(7.7,0),0.059,0.14,yellow);
        stroke(mouth(8.2,-0.15),mouth(8.2,-3.3),0.06,0.42,white);
        for(const side of [-1,1]){
          const point=(d,v)=>mouth(12.7+d*side,side*1.72+v);
          stroke(point(-1.7,0),point(1.6,0),0.061,0.22,white);
          for(const wing of [-1,1])stroke(point(0.35,0.61*wing),point(1.6,0),0.061,0.2,white);
        }
        for(const [x,z] of [[-258,-183],[-236,-218],[-220,-154]]){
          post(x,0,z,0.16,7.2,steel);
          post(x,0,z,0.29,0.9,cream);
          slab(x,7.18,z,2,0.15,0.56,steel);
          box(B.lamp,x,7.13,z,1.88,0.05,0.48,0,1,{bottom:true});
        }

        // All garage roads follow the source map, with the entry lanes
        // tucked beneath the elevated exit along the north face of Blue.
        const spur=AUS.roads.path(ctx.field.roads[2720],ctx.field.roads);
        const nearSpur=([x,,z])=>spur.some((p,i)=>i && kit.segDist([x,z],spur[i-1],p)<2.85);
        // Only upper-floor exits interrupt the parapet. Trim its segments
        // to the actual edges of each feeder and turn back to the facade.
        const exits=access.paths.filter(p=>p.name==='Exit aisle');
        const trimExitRail=([a,z0],[b,z1])=>{
          if(b>=a || z1<-371 || z1>-360)return false;
          const feeder=exits.find(({pts,half})=>a>pts[0][0]-half && b<pts[0][0]+half);
          if(!feeder)return false;
          const x=feeder.pts[0][0],w=feeder.half;
          const z=t=>z0+(z1-z0)*(t-a)/(b-a);
          const rail=(u,v)=>{
            if(u<=v)return;
            slab((u+v)/2,parking.blue-0.4,(z(u)+z(v))/2,Math.hypot(u-v,z(u)-z(v)),
              1.18,0.28,cream,-Math.atan2(z(u)-z(v),u-v));
          };
          rail(a,x+w);
          rail(x-w,b);
          for(const t of [x-w,x+w]){
            if(t<b || t>=a)continue;
            const end=-354-(t+713.7)*0.021;
            slab(t,parking.blue-0.4,(z(t)+end)/2,0.28,1.18,end-z(t),cream);
          }
          return true;
        };
        for(const {pts,tops,half,name,flat=pts.length-1,onDeck,indoor,key} of [...access.paths,...access.interiors]){
          const left=kit.offset(pts,half);
          const pos=(i,s,h=0)=>[pts[i][0]+(left[i][0]-pts[i][0])*s,tops[i]+h,pts[i][1]+(left[i][1]-pts[i][1])*s];
          if(name==='Red entry'){
            // Taper the extra width into the last 21 metres of the approach.
            const edge=kit.offset(ctx.field.roads[1752].p,5.325);
            const a=kit.at(edge,kit.length(edge)-21).p;
            const planPoint=(i,s)=>{const [x,,z]=pos(i,s);return [x,z];};
            const start=planPoint(0,1-0.53/half), end=planPoint(0,-1);
            cap(tint(B.asphalt,'#888b8f'),[a,end,planPoint(0,1)],0.036,9);
            stroke(a,start,0.047,0.14,yellow);
            // Cover the old service-drive triangle and stripe the fork.
            const main=ctx.field.roads[1428].p;
            const shoulder=kit.offset(main,3.65);
            const gore=[[-750,-268.1],...pts.slice(12,44).map((_,i)=>planPoint(i+12,-0.94)),
              kit.at(shoulder,65).p,shoulder[1]];
            cap(tint(B.asphalt,'#8b8f94'),gore,0.032,8);
            for(let i=15;i<=39;i+=3){
              const point=planPoint(i,-0.84),on=kit.at(shoulder,1.5*i);
              stroke(point,on.p,0.052,0.36,white);
            }
          }
          const lifted=name==='Rental return'||name==='Blue exit'||name==='Red entry'||name==='Red exit';
          for(let i=1;i<pts.length;i++){
            if(i>flat) break;
            const j=i-1,[x,z]=pts[i];
            const corners=[pos(j,1),pos(j,-1),pos(i,-1),pos(i,1)];
            const deck=indoor || onDeck[i];
            const accent=key==='West'||name==='Rental return'?'#267873':
              key==='Red'||name.startsWith('Red')?'#a44440':'#336ba7';
            quad(tint(B.asphalt,deck?'#b7b5ad':'#82868b'),...corners,[0,1,0],corners.map(p=>[p[0]/9,p[2]/9]));
            if(deck && i%10===4 && Math.abs(tops[i]-tops[j])<0.002 && (!key || tops[i]<access.ramps[key].top)){
              const room=key==='West'||name==='Rental return'?3.8:key==='Red'||name.startsWith('Red')?3.2:3.7;
              const angle=-Math.atan2(z-pts[j][1],x-pts[j][0]);
              slab(x,tops[i]+room-0.60,z,2.45,0.11,0.33,steel,angle);
              box(B.lamp,x,tops[i]+room-0.63,z,2.26,0.05,0.24,angle,1,{bottom:true});
            }
            if(!deck && (tops[i]>0.18 || tops[j]>0.18))
              quad(tint(B.concrete,'#aba698'),...corners.map(([x,y,z])=>[x,y-0.38,z]),[0,-1,0]);
            for(const s of [-1,1]){
              const stripe=(k,t)=>pos(k,s*(1-t/half),0.012);
              if(name==='Blue exit' && s>0 && !deck && trimExitRail(left[j],left[i]))continue;
              const mouth=name==='Blue entry' && s<0 &&
                parking.blueDoors.some(X=>Math.abs(X-x)<3.8) && z>-369 && z<-360;
              const junction=name==='Entry aisle' && i<=3 || name==='Exit aisle' && i>=pts.length-3;
              const atFork=name==='Red entry'
                ? s<0 ? i<14 : nearSpur(stripe(i,0.53)) || nearSpur(stripe(j,0.53))
                : name==='Blue entry' && i<4;
              // Leave the edge of a through aisle open at side turns.
              const opening=(name==='Red aisle' && s<0 && Math.abs(x+345)<7) ||
                (name==='Blue entry collector'||name==='Blue exit collector') &&
                  s>0 && parking.blueDoors.some(X=>Math.abs(x-X)<3.1);
              if(!mouth && !junction && !atFork && !opening)face(stripe(j,0.46),stripe(j,0.6),stripe(i,0.6),stripe(i,0.46),s===1?yellow:white);
              if(deck && !junction && !mouth && !opening){
                const band=(k,t)=>pos(k,s*(1-t/half),0.013);
                face(band(j,0.14),band(j,0.40),band(i,0.40),band(i,0.14),accent);
              }
              if(deck || !lifted || mouth || Math.max(tops[i],tops[j])<0.12)continue;
              const roadEdge=(k,t,h)=>pos(k,s*(1-t/half),h);
              const lo= k=>-Math.min(0.46,tops[k]);
              const hi= k=>Math.min(0.78,tops[k]*1.7);
              const wall=t=>[roadEdge(j,t,lo(j)),roadEdge(i,t,lo(i)),roadEdge(i,t,hi(i)),roadEdge(j,t,hi(j))];
              const normal=pos(i,s).map((v,k)=>v-pos(i,0)[k]);
              quad(tint(B.paint,'#c5beb2'),...wall(0),normal);
              quad(B.paint,...wall(0.28),normal.map(n=>-n));
              face(roadEdge(j,0,hi(j)),roadEdge(i,0,hi(i)),roadEdge(i,0.28,hi(i)),roadEdge(j,0.28,hi(j)),cream);
            }
          }
          if(!name.endsWith('aisle') && name!=='Blue bay link') for(let i=indoor?7:19;i<pts.length-3;i+=indoor?16:31){
            const t=[i-2,i-1,i,i+1];
            if(i+1>flat || (!indoor && Math.abs(tops[i-2]-tops[i+1])>0.01) ||
              name.startsWith('Blue') && parking.blueDoors.some(x=>Math.abs(pts[i][0]-x)<7))continue;
            const arrow=(n,a)=>pos(t[n],a/half,0.022);
            face(arrow(0,-0.18),arrow(0,0.18),arrow(2,0.18),arrow(2,-0.18),white);
            face(arrow(2,-0.86),arrow(2,0.86),arrow(3,0.01),arrow(3,-0.01),white);
          }
          if(name==='Blue exit'||name==='Rental return'||name==='Red exit'){
            for(let i=9;i<flat;i+=6){
              if(tops[i]<0.95 || onDeck[i])continue;
              for(const side of [-1,1]){
                const [x,y,z]=pos(i,side*(1-0.14/half),0.78);
                slab(x,y,z,0.16,0.065,0.16,side>0?yellow:white);
              }
            }
          }
          // Support the elevated portions over the verge. Keep the
          // lower Blue entry road clear under the outbound deck.
          const piers=name==='Red entry'?[119,128]:name==='Red exit'?[9,18,26]:
            name==='Blue exit'?[165,176,187,195]:[];
          for(const i of piers){
            const [x,z]=pts[i],h=tops[i]-0.38;
            if(h<0.42)continue;
            const angle=-Math.atan2(z-pts[i-1][1],x-pts[i-1][0]);
            post(x,0,z,0.49,h-0.16,'#b5ae9e');
            slab(x,h-0.26,z,0.94,0.26,2*half-0.32,cream,angle);
          }
          if(name==='Rental return')for(let i=17;i<pts.length-10;i+=11){
            if(onDeck[i])continue;
            const [x,z]=pts[i],h=tops[i]-0.38;
            if(h>0.3) post(x,0,z,0.46,h,'#b3ada2');
          }
          if(name==='Blue exit')for(let i=29;i<pts.length;i+=12){
            const [x,z]=pts[i];
            if(x<-703 || x>-528 || z<-370 || parking.blueDoors.some(X=>Math.abs(x-X)<3.8))continue;
            const [a,,b]=pos(i,1.27);
            post(a,0,b,0.32,3.38,'#bab4aa');
            slab(x,3.15,z,0.8,0.25,8.45,cream);
          }
        }
        // Paint a buffer at the closed end and reflector bands at both
        // corners so the back of the ramp cannot read as a second entrance.
        for(const {x,z,top,half} of Object.values(access.ramps)){
          const y=top+0.022;
          for(let t=-half;t<half-0.7;t+=0.75)
            stroke([x-2.5,z+t],[x-0.53,z+t+0.72],y,0.13,yellow);
          stroke([x-2.52,z-half],[x-2.52,z+half],y,0.13,yellow);
          for(const side of [-1,1]){
            const Z=z+side*(half-0.37);
            slab(x-0.36,top+0.24,Z,0.07,0.62,0.83,'#283037');
            for(let i=0;i<3;i++)slab(x-0.403,top+0.245,Z-0.3+i*0.3,0.028,0.61,0.13,yellow);
          }
        }
        signBridge(-639,-214,-PI/2,0,0.03,3.72);
        signBridge(-734,-362.5,-PI/2,1,0.03,3.7);
        signBridge(-568,-375,-PI/2,12,0.03,3.48);
        // Keep raised ramp signs on the parapets, away from traffic below.
        for(const [name,index,id,angle] of [['Blue exit',222,13,-PI/2],['Red exit',27,15,-PI/2],
                                            ['Rental return',52,14,-PI/2]]){
          const route=access.paths.find(p=>p.name===name);
          const [x,z]=route.pts[index],y=route.tops[index];
          signBridge(x,z,angle,id,y,route.half-0.15);
        }
        // Deep blue fins on the outside of the Blue ramp. Keep the
        // underside open where drive lanes pass below the return bend.
        const blueRamp=access.paths.find(path=>path.name==='Blue exit');
        const away=kit.offset(blueRamp.pts,-blueRamp.half-0.07);
        for(let i=1;i<away.length;i++){
          const [x,z]=away[i],y=blueRamp.tops[i];
          if(z>-373 || x>-654 || y<0.27)continue;
          const [a,b]=away[i-1],angle=-Math.atan2(z-b,x-a);
          slab(x,0,z,0.64,y+0.66,0.16,i%3===0?'#2374b1':'#18538f',angle);
          slab(x,y+0.67,z,1.54,0.13,0.22,cream,angle);
        }
        // Portal frames, bollards and ceiling strips at the garage mouths.
        const portals=[[-588.3,-214.9,-PI/2,parking.red,0],[-318.3,-227.6,PI,parking.red,4],
          [-425.45,-370.7,-PI/2,3.8,12]];
        for(const x of parking.blueDoors)
          portals.push([x,-354.5-(x+713.7)*0.021,PI,0,1]);
        for(const [x,z,angle,y,id] of portals){
          const colour=id===1?'#164d8f':id===0?'#a33332':'#226257';
          const dx=Math.cos(angle),dz=-Math.sin(angle);
          for(const s of [-1,1]){
            const X=x+dx*s*3.38,Z=z+dz*s*3.38;
            slab(X,y,Z,0.5,3.18,0.74,colour,angle);
            post(X+dz,y,Z-dx,0.14,0.91,yellow);
            post(X+dz,y+0.64,Z-dx,0.145,0.11,steel);
          }
          slab(x,y+2.63,z,7.26,0.53,0.68,colour,angle);
          slab(x,y+2.49,z,5.8,0.13,0.19,yellow,angle);
          box(B.lamp,x,y+2.46,z,4.8,0.055,0.12,angle,1,{bottom:true});
          panel(x-dz*0.4,y+2.57,z+dx*0.4,angle,id,3.5,false);
        }
        // The upper doors open onto the Blue exit deck. Mount the
        // header on the fascia above each opening, facing the approach.
        for(const x of [-713.5,-655.1,-605.5,-556.5,-503.9]){
          const z=-354-(x+713.7)*0.021;
          panel(x,6.66,z-0.21,PI,13,3.35);
          panel(x,6.42,z+0.38,0,11,3.35);
          for(const s of [-1,1])slab(x+s*3.17,3.71,z,0.28,2.98,0.47,'#17539a');
        }
        // Finish the return entrance from the public road side, with
        // a continuous coloured fascia and a visible bend beyond the door.
        for(const [x,z,w,angle,id,color] of [
          [-412,-377.24,25,PI,12,'#176864'],
          [-577,-222.89,19,PI,0,'#a33332'],
          [-459,-359.73,14,PI,1,'#17539a']]){
          const y=id===0?5.68:id===1?6.68:6.88;
          slab(x,y,z,w,0.7,0.23,color,angle);
          panel(x,y-0.22,z-0.15,angle,id,5.55);
        }
        for(const [x,z,y,angle,id] of [[-407,-370.7,3.8,-PI/2,14],
          [-394,-349,3.8,PI,14],[-461.6,-338,0,PI,1],[-503.9,-336,3.7,0,11],
          [-551,-215,3.2,-PI/2,0],[-339,-220,3.2,-PI/2,4]]){
          const h=y+2.33, width=y===3.2?1.92:2.76;
          panel(x,h,z,angle,id,width);
          for(const side of [-1,1]){
            const offset=side*width*0.4;
            const ceiling=y+(y===3.2?3.2:y===3.8?3.8:3.7)-0.44;
            post(x+Math.cos(angle)*offset,h+width/4,z-Math.sin(angle)*offset,0.04,
              Math.max(0.03,ceiling-h-width/4),steel);
          }
        }
        // Chevron markers face each incoming lane at the first bend.
        function directionBoard(x,y,z,angle,colour){
          const point=(w,h,d=0)=>[x+w*Math.cos(angle)+d*Math.sin(angle),y+h,z-w*Math.sin(angle)+d*Math.cos(angle)];
          for(let k=-1;k<=1;k++){
            const w=k*1.08,[X,Y,Z]=point(w,0.86);
            slab(X,Y,Z,1.02,0.94,0.11,colour,angle);
            for(const d of [-1,1])tube(tint(B.paint,white),
              point(w-0.19,1.32+d*0.28,0.08),point(w+0.18,1.32,0.08),0.054,6);
          }
          for(const sign of [-1,1])post(...point(sign*1.37,0),0.058,1.04,steel);
        }
        directionBoard(-390.6,3.8,-370.4,-PI/2,'#176864');
        directionBoard(-461.6,0,-322.2,PI,'#17539a');
        // Frame the rental return above the access road.
        for(const z of [-361.4,-347.4]){
          for(let i=-6;i<=6;i++)slab(-425.31,1,z+i*0.48,0.36,17.7,0.28,i%3?'#20626b':'#42888a');
        }
        panel(-425.6,12.5,-361.4,-PI/2,10,9.2);
        // A sequence of blue panels identifies the long north elevation.
        for(const x of [-697,-637,-588,-538,-480]){
          const z=-354.6-(x+713.7)*0.021;
          for(let i=-6;i<=6;i++)
            slab(x+0.51*i,1,z-0.011*i,0.3,17.5,0.32,i%3?'#19588c':'#327db3',0);
          if(x===-697 || x===-480)panel(x,13.2,z-0.33,PI,1,9.1);
        }
        // Direct drivers before they reach the two-way split. Leave
        // 2.45 m under the boards and hang them from the winding above.
        for(const [z,id] of [[-394.92,8],[-392.58,9]]){
          panel(-241.8,11.5,z,-PI/2,id,2.24);
          post(-241.8,12.05,z,0.045,0.57,steel);
        }
        // Yellow reflectors on the nose of the split.
        for(const i of [0,1,2]){
          slab(-230.65+i*0.36,9.86,-390.3+i*0.12,0.21,0.08,0.28,yellow,-0.3);
        }
        for(const [x,z] of [[-356,-376.65],[-339,-376.4],[-211,-377.3],[-222,-367.3]])
          panel(x,2.58,z,PI,11,3.25);
        // Recessed light bands line the rental exit doors.
        for(const [x,z] of [[-211.2,-377.3],[-222,-367.3]]){
          slab(x,2.58,z,7.3,0.57,0.48,steel);
          for(const sign of [-1,1])post(x+sign*3.02,0,z,0.15,0.95,yellow);
          box(B.lamp,x,2.49,z,6,0.08,0.35,0,1,{bottom:true});
        }
        // Identify the garage from the bend in the outbound road.
        panel(-272.02,3.37,-172,PI/2,0,9.8);
        // Covered pedestrian bridges and through paths. Blue reaches Red
        // at the back. Red reaches two raised crossings at the front.
        function footway(x,z0,z1,y0,y1,bridge,roof,sign){
          const n=Math.ceil((z1-z0)/5.4);
          const Y=t=>y0+t*(y1-y0),Z=t=>z0+t*(z1-z0);
          const at=(dx,t,h=0)=>[x+dx,Y(t)+h,Z(t)];
          const strip=(a,b,h,c)=>face(at(a,0,h),at(b,0,h),at(b,1,h),at(a,1,h),c);
          strip(-3,3,0.02,'#c9c6ba');
          strip(-2.12,2.12,0.03,'#b9b7ac');
          if(bridge)quad(tint(B.paint,steel),at(-3,0,-0.44),at(3,0,-0.44),at(3,1,-0.44),at(-3,1,-0.44),[0,-1,0]);
          for(const s of [-1,1]){
            strip(s*2.16,s*2.3,0.04,yellow);
            if(bridge){
              quad(tint(B.paint,cream),at(s*3,0,-0.44),at(s*3,1,-0.44),at(s*3,1,0.16),at(s*3,0,0.16),[s,0,0]);
              for(const h of [0.38,0.74,1.1])tube(tint(B.paint,steel),at(s*2.87,0,h),at(s*2.87,1,h),0.055,6);
              for(let k=0;k<=n*2;k++)post(x+s*2.87,Y(k/(2*n)),Z(k/(2*n)),0.06,1.13,steel);
            }
            if(roof){
              const a=at(0,0,4.54),b=at(0,1,4.54),c=at(s*3.25,1,3.93),d=at(s*3.25,0,3.93);
              quad(tint(B.seam,'#c3cbd0'),a,b,c,d,[0,1,0],[[0,0],[0,n*2],[1, n*2],[1,0]]);
              quad(tint(B.paint,cream),a,b,c,d,[0,-1,0]);
              tube(tint(B.paint,steel),d,c,0.12,6);
            }
          }
          for(let k=0;k<n;k++){
            const t=(k+0.5)/n,y=Y(t),z=Z(t);
            if(roof){
              for(const s of [-1,1]){
                post(x+s*2.61,y,z,0.105,4.04,steel);
                tube(tint(B.paint,steel),at(s*2.65,t,3.84),at(0,t,4.44),0.10,6);
              }
              slab(x,y+3.82,z,5.54,0.15,0.18,steel);
              box(B.lamp,x,y+3.77,z,2,0.06,0.22,0,1,{bottom:true});
            }
          }
          if(sign!=null){
            for(const t of [0.12,0.88])for(const dx of [-1.74,1.74])post(x+dx,Y(t)+3.83,Z(t),0.04,0.37,steel);
            for(const t of [0.12,0.88]){
              panel(x,Y(t)+2.68,Z(t)-0.002,PI,sign,4.6);
              // The two directions share the same housing.
              panel(x,Y(t)+2.68,Z(t)+0.002,0,sign===2?5:6,4.6,false);
            }
          }
        }
        for(const x of parking.blueWalks){
          footway(x,access.blueFront(x)-0.4,access.redBack(x)+0.4,2*parking.blue,2*parking.red,true,true,3);
          if(x!==-482)footway(x,access.redBack(x)+0.4,-117,6.4,6.4,false,true,null);
        }
        slab(-469,6.404,-117,192,0.01,5.9,'#ccc9be');
        for(const dz of [-2.3,2.3]) slab(-469,6.415,-117+dz,192,0.004,0.13,yellow);
        for(const {x,z,from,to} of access.crossings){
          footway(x,access.redBack(x)+0.3,from,6.4,6.4,false,true,null);
          footway(x,from,to,6.4,6,true,true,2);
          for(const s of [-1,1]){
            slab(x+s*2.84,6.018,z,0.18,0.012,18.92,white);
            for(const side of [-1,1])post(x+s*2.64,6,z+side*10.13,0.116,1.02,steel);
          }
          for(let k=-8;k<=8;k++)slab(x,6.018,z+k*1.1,5.3,0.012,0.56,white);
          slab(x-6.9,5.864,z,0.46,0.01,17.6,white);
          for(const side of [-1,1])slab(x,6.018,z+side*10.1,5.8,0.023,0.78,yellow);
        }
      }
      garageDetails();
      /* ================================================================== blast fences, walls and the airfield fence */
      const posts = [], signsOnFence = [];
      function chainLink(line, o = {}) {            // 2.4 m chain-link on posts 3 m apart, three strands of barbed wire on outriggers
        const pts = kit.resample(line, 3), side = o.side || 1, h = 2.4;
        let run = 0;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i], c = pts[i + 1], prev = pts[i - 1] || a, nxt = c || a, dx = nxt[0] - prev[0], dz = nxt[1] - prev[1], L = Math.hypot(dx, dz) || 1, nx = (side * dz) / L, nz = (-side * dx) / L;
          posts.push({ x: a[0], y: 0, z: a[1], ry: -Math.atan2(nz, nx) });
          if (!c) break;
          const len = kit.dist(a, c), u0 = run / 0.5, u1 = (run + len) / 0.5; run += len;
          quad(B.chain, [a[0], 0.05, a[1]], [c[0], 0.05, c[1]], [c[0], h, c[1]], [a[0], h, a[1]], null, [[u0, 0.1], [u1, 0.1], [u1, 4.8], [u0, 4.8]]);
          tint(B.metal, '#a7abae'); tube(B.metal, [a[0], h, a[1]], [c[0], h, c[1]], 0.022, 4);
          if (!o.plain) { const cx = c[0] - a[0], cz = c[1] - a[1], cl = Math.hypot(cx, cz) || 1, mx = (side * cz) / cl, mz = (-side * cx) / cl; quad(B.wire, [a[0] + mx * 0.04, h + 0.05, a[1] + mz * 0.04], [c[0] + mx * 0.04, h + 0.05, c[1] + mz * 0.04], [c[0] + mx * 0.34, h + 0.4, c[1] + mz * 0.34], [a[0] + mx * 0.34, h + 0.4, a[1] + mz * 0.34], null, [[u0 / 2, 0], [u1 / 2, 0], [u1 / 2, 1], [u0 / 2, 1]]); }
          if (o.signs && i % 9 === 4) signsOnFence.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, -Math.atan2(nz, nx)]);
        }
      }
      function rollingGate(a, c) {                  // a sliding chain-link gate leaf on a tube frame
        const h = 2.3, len = kit.dist(a, c);
        tint(B.metal, '#a7abae');
        for (const y of [0.18, h]) tube(B.metal, [a[0], y, a[1]], [c[0], y, c[1]], 0.04, 5);
        for (let k = 0; k <= 4; k++) { const x = a[0] + ((c[0] - a[0]) * k) / 4, z = a[1] + ((c[1] - a[1]) * k) / 4; tube(B.metal, [x, 0.18, z], [x, h, z], 0.035, 5); }
        tube(B.metal, [a[0], 0.18, a[1]], [c[0], h, c[1]], 0.02, 4);
        quad(B.chain, [a[0], 0.2, a[1]], [c[0], 0.2, c[1]], [c[0], h, c[1]], [a[0], h, a[1]], null, [[0, 0.4], [len / 0.5, 0.4], [len / 0.5, 4.6], [0, 4.6]]);
        tint(B.paint, '#e9c21f'); for (const p of [a, c]) cyl(B.paint, p[0], 0, p[1], 0.11, 0.11, 2.6, 8, { top: true });
      }
      {
        chainLink(AUS.westFence,{side:-1,signs:true});
        // West blast screen as seen from the departures approach. Separate
        // inclined panels leave a narrow gap above each horizontal stiffener.
        const bays=kit.resample(AUS.westBlast,2.85);
        const foot=(i,y,d=0)=>[bays[i][0],y,bays[i][1]+0.44*y+d];
        thickWall(tint(B.concrete,'#aba89d'),bays,0,0.26,0.78,3);
        for(let i=0;i<bays.length;i++){
          const steel=tint(B.metal,'#a3adb1');
          tube(steel,foot(i,0.1),foot(i,4.85),0.09,6);
          tube(steel,foot(i,0,-1.8),foot(i,3.45),0.075,5);
          tube(steel,foot(i,0,-1.8),foot(i,0.2),0.075,5);
          if(i===0 || i===bays.length-1){
            tube(steel,foot(i,4.8),foot(i,5.18),0.05,5);
            const [x,y,z]=foot(i,5.1);
            cyl(tint(B.paint,'#e13f28'),x,y,z,0.12,0.09,0.23,8,{top:true});
          }
          if(!i)continue;
          for(let row=0;row<4;row++){
            const low=0.3+row*1.13, high=low+1.06;
            const panel=tint(B.siding,row%2?'#59656d':'#4b5860');
            for(const side of [-1,1])
              quad(panel,foot(i-1,low),foot(i,low),foot(i,high),foot(i-1,high),[0,0,side],
                [[0,0],[3,0],[3,1],[0,1]]);
            tube(steel,foot(i-1,high),foot(i,high),0.055,5);
          }
        }
        // the low blast fence along the apron's north edge (2 m shadow) and the tall one round the northeast corner
        // (6 to 7 m shadow), with steel posts behind it
        tint(B.concrete, '#c9c4b9'); thickWall(B.concrete, [[-98, -195], [100, -195]], 0, 2.1, 0.25, 3);
        const tall = kit.resample([[100, -195.2], [128, -195.4], [178, -175.2], [178.4, -150]], 4.6);
        tint(B.siding, '#a9b0b5'); thickWall(B.siding, tall, 0.5, 6.5, 0.22, 1.6);
        tint(B.concrete, '#bdb7ac'); thickWall(B.concrete, tall, 0, 0.5, 0.5, 3);
        tint(B.metal, '#7d8387');
        const tn = kit.offset(tall, 1).map((p, i) => [p[0] - tall[i][0], p[1] - tall[i][1]]);
        tall.forEach((p, i) => { const q = [p[0] + tn[i][0] * 0.3, p[1] + tn[i][1] * 0.3], f = [p[0] + tn[i][0] * 2.6, p[1] + tn[i][1] * 2.6]; tube(B.metal, [q[0], 0, q[1]], [q[0], 6.5, q[1]], 0.11, 5); tube(B.metal, [f[0], 0, f[1]], [q[0], 4.6, q[1]], 0.08, 5); });
        // the 4 m wall between Service Avenue and the apron (3 m wide shadow on a diagonal), from the terminal to the gate
        tint(B.concrete, '#d2ccc0'); thickWall(B.concrete, kit.resample([[-230.6, -60], [-116.1, -205.2]], 6), 0, 4.2, 0.3, 3);
        // the airfield fence north of the service road, where the photo shows its posts, and the plant's compound fence
        chainLink([[-112, -208], [-60, -207.7], [22.5, -207.5]], { side: 1, signs: true });
        chainLink([[22.5, -207.5], [22.5, -210.8], [100, -210.8], [104, -214.5]], { side: 1, signs: true });
        chainLink([[22.5, -210.8], [22.3, -230.4], [-1.2, -263.1], [-34.4, -289.7], [-38.8, -284.6], [-45.8, -276]], { side: -1, plain: true });
        chainLink([[-85.4, -224], [-99.6, -207.9]], { side: 1, plain: true });
        chainLink([[162, -220], [162, -208]], { side: -1 }); chainLink([[162, -199], [162, -186.5]], { side: -1 }); chainLink([[162, -220], [178, -219.5], [178.2, -236]], { side: 1 });
        rollingGate([162, -207.8], [162, -199.2]);            // the gate across the service road, where the fence line crosses it
        rollingGate([-116.1, -205.2], [-112.2, -207.9]);      // the gate between Service Avenue and the gate plaza
        // guardrail along the south side of the service road (the line of posts on the photo)
        const gr = kit.resample([[30, -201.2], [100, -201.5], [128, -200.6], [148, -196.8], [160.5, -196.5]], 1.9);
        tint(B.metal, '#b5b9bb'); thickWall(B.metal, gr, 0.46, 0.76, 0.07, 1);
        gr.forEach((p, i) => { if (i % 2 === 0) box(B.metal, p[0], 0, p[1] - 0.08, 0.1, 0.72, 0.12); });
        // the booth at the gate plaza: 3.3 m square with a hipped roof on the photo, 3 m shadow
        const bx = -115.2, bz = -199.2, br = 0.66;
        tint(B.paint, '#dcd8cc'); box(B.paint, bx, 0, bz, 3.3, 1.0, 3.3, br, 1, { top: false }); box(B.paint, bx, 2.1, bz, 3.3, 0.5, 3.3, br, 1, { top: false });
        tint(B.paint, '#1b242b'); box(B.paint, bx, 1.0, bz, 3.2, 1.1, 3.2, br, 1, { top: false });
        tint(B.paint, '#dcd8cc'); for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [1.6, 1.6], [-1.6, 1.6]]) { const c = Math.cos(br), s = Math.sin(br); box(B.paint, bx + dx * c + dz * s, 1.0, bz - dx * s + dz * c, 0.16, 1.1, 0.16, br, 1, { top: false }); }
        tint(B.seam, '#3b3f43'); pyramid(B.seam, bx, 2.6, bz, 4.5, 4.5, 0.95, br); tint(B.paint, '#2e3134'); box(B.paint, bx, 2.5, bz, 4.5, 0.1, 4.5, br, 1, { bottom: true });
        tint(B.paint, '#e9c21f'); for (const [x, z] of [[-112.6, -201.6], [-113.6, -196.4], [-117.4, -196.8], [-111.2, -199]]) cyl(B.paint, x, 0, z, 0.1, 0.1, 1.05, 8, { top: true });
        // Stop sign at the booth. All road gantries are built together in landside.js.
        const signFace = (x, y, z, w, h, ry, u0, v0, u1, v1) => { const c = Math.cos(ry), s = Math.sin(ry), hw = w / 2; quad(B.sign, [x - hw * c, y, z + hw * s], [x + hw * c, y, z - hw * s], [x + hw * c, y + h, z - hw * s], [x - hw * c, y + h, z + hw * s], null, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); };
        tint(B.metal, '#9da1a4'); tube(B.metal, [-118.6, 0, -195.4], [-118.6, 2.9, -195.4], 0.035, 5); signFace(-118.6, 2.1, -195.36, 0.76, 0.76, -0.5, 0.445, 0.016, 0.93, 0.984);
        signsOnFence.forEach(([x, z, ry]) => { const c = Math.cos(ry), s = Math.sin(ry); signFace(x + c * 0.03, 1.25, z - s * 0.03, 0.5, 0.66, ry - PI / 2, 0.01, 0.02, 0.365, 0.98); });
        // roll-off containers standing along the wall on the apron side (dark boxes with 2 m shadows on the photo)
        const wd = -Math.atan2(-0.786, 0.619);
        for (const [x, z, c] of [[-195, -111.2, '#3d5a47'], [-204.6, -99.2, '#4d4a45'], [-212.2, -90.6, '#3d5a47'], [-218.8, -81.6, '#5e4a3a'], [-223.4, -75.6, '#3d5a47'], [-227.4, -69.2, '#4d4a45']]) {
          tint(B.paint, c); box(B.paint, x, 0.15, z, 6.4, 1.9, 2.4, wd, 1, { top: false }); tint(B.paint, '#26282a'); box(B.paint, x, 0.9, z, 6.1, 0.1, 2.1, wd);
        }
      }
      // fence posts: one shape, many copies (the arm at the top carries the barbed wire)
      {
        const g = raw(); g.tint = lin('#a7abae');
        tube(g, [0, 0, 0], [0, 2.46, 0], 0.045, 6); tube(g, [0, 2.4, 0], [0.36, 2.82, 0], 0.025, 4);
        group.add(kit.instances(toGeometry(g), M.metal, posts));
        // concrete barriers along the apron's east edge (the black and white dashes on the photo): 3 m units
        const j = raw(); j.tint = lin('#c9c5ba');
        const prof = [[-0.3, 0], [-0.3, 0.08], [-0.16, 0.33], [-0.1, 0.81], [0.1, 0.81], [0.16, 0.33], [0.3, 0.08], [0.3, 0]];
        for (let k = 0; k < prof.length - 1; k++) { const a = prof[k], c = prof[k + 1]; quad(j, [a[0], a[1], 1.5], [a[0], a[1], -1.5], [c[0], c[1], -1.5], [c[0], c[1], 1.5], [k < 3 ? -1 : k > 3 ? 1 : 0, k === 3 ? 1 : 0.2, 0], [[0, a[1]], [1, a[1]], [1, c[1]], [0, c[1]]]); }
        for (const s of [-1, 1]) { quad(j, [-0.3, 0, 1.5 * s], [0.3, 0, 1.5 * s], [0.1, 0.81, 1.5 * s], [-0.1, 0.81, 1.5 * s], [0, 0, s]); }
        const list = []; for (let z = -171; z < 150; z += 3.6) list.push({ x: 174.3 + (z > 95 ? 1.6 : 0), y: 0, z });
        group.add(kit.instances(toGeometry(j), M.concrete, list));
      }

      /* ================================================================== apron floodlights and street lights
         Bases and heights from the pole shadows (tools-context/find-shadows.js, then by eye on enlarged crops).
         [x, z, height, the way the lamps face in degrees clockwise from north] */
      const MASTS = [
        [-62, 230, 22.9, 0], [-28, 218, 22.9, 0], [15, 216.5, 22.9, 0], [63, 216, 22.9, 0], [103, 216, 22.9, 0], [146, 208.5, 19.5, 350],     // 75 ft masts along the south stands
        [-97, -191, 12.4, 180], [-54, -191, 12.4, 180], [-9.5, -191, 12.4, 180], [35, -191, 12.4, 180], [80.5, -191, 12.4, 180], [21.5, -194, 17.5, 180],   // north edge, 44 m apart
        [179.5, -151, 12.2, 270], [180, -47.5, 12.5, 270], [179.3, 26.9, 11.5, 270], [182.5, 75.5, 12.5, 270], [182.9, 152.7, 11.5, 270], [181.7, 209.6, 15.5, 300],   // east edge
        [-244, 225, 13, 20], [-289.5, 241.5, 13, 20],                                                                                         // southwest, by the service road
      ];
      {
        const pole = raw(); pole.tint = lin('#b4b8ba');
        cyl(pole, 0, 0, 0, 0.3, 0.13, 1, 10);
        const base = raw(); base.tint = lin('#bdb8ad'); cyl(base, 0, 0, 0, 0.55, 0.55, 0.9, 10, { top: true });
        const head = raw(), lens = raw(); head.tint = lin('#5a5f63');
        box(head, 0, -0.42, -0.02, 2.9, 0.12, 0.12); box(head, 0, -1.22, -0.02, 2.9, 0.12, 0.12); box(head, 0, -1.3, -0.02, 0.14, 1.3, 0.14);
        for (const y of [-0.36, -1.16]) for (let k = 0; k < 4; k++) {
          const x = -1.11 + k * 0.74;
          head.tint = lin('#3c4044'); box(head, x, y - 0.22, 0.22, 0.56, 0.46, 0.34, 0, 1, { rx: 0.5, pivot: 0.23, bottom: true });
          const c = Math.cos(0.5), s = Math.sin(0.5), P = (lx, ly) => [x + lx, y + 0.01 + ly * c - 0.18 * s, 0.22 + ly * s + 0.18 * c];
          quad(lens, P(-0.25, -0.2), P(0.25, -0.2), P(0.25, 0.2), P(-0.25, 0.2), [0, -s, c]);
        }
        const tall = [], bases = [], heads = [];
        for (const [x, z, h, face] of MASTS) {
          if(!AUS.pieces.ground.clearForMast(ctx.field || AUS.field,x,z)) continue;
          const k = h > 16 ? 1 : 0.72, ry = PI - (face * PI) / 180;      // the head is modeled facing +z, which is south
          tall.push({ x, y: 0, z, sx: k, sy: h, sz: k }); bases.push({ x, y: 0, z, sx: k, sz: k });
          heads.push({ x, y: h + 0.25 * k, z, ry, sx: k, sy: k, sz: k });
          lampsBig.push([x + Math.sin((face * PI) / 180) * 0.4, h - 0.5 * k, z - Math.cos((face * PI) / 180) * 0.4]);
        }
        group.add(kit.instances(toGeometry(pole), M.metal, tall), kit.instances(toGeometry(base), M.concrete, bases), kit.instances(toGeometry(head), M.paint, heads));
        const lm = kit.instances(toGeometry(lens), M.lamp, heads); lm.castShadow = false; group.add(lm);
      }
      {
        // street lights: a tapered pole with a mast arm and a cobra head, as in ref/context/AUS-Roadways.jpg.
        // [x, z, arm direction in degrees clockwise from north]. Bases beside the boulevard are from the photo's
        // shadows; the others follow the road edges at the spacing seen there.
        // Move exit lights to the shoulders of the mapped carriageways.
        const ROAD_LIGHTS = [
          [-183.2, -170.6, 310], [-199.3, -148.6, 310], [-221.5, -134, 310], [-150.3, -183, 130], [-166, -150.5, 130], [-187.5, -119, 130], [-143.5, -193, 130],
          [-215, -130, 130], [-187.2, -165.7, 130], [-157.0, -199.2, 310], [-129.6, -212.2, 300], [-112.8, -233.6, 305], [-96.8, -256.6, 305], [-81.6, -280.2, 305], [-61.3, -302.3, 300], [-45.3, -326.3, 295], [-39, -353, 290], [-30, -376, 285],
          [-150.8, -222.6, 130], [-128, -250, 125], [-112, -274, 125], [-94, -300, 125], [-262, -79, 180], [-240, -70.5, 140],
          [-22, -203.6, 180], [22, -203.8, 180], [66, -204, 180], [110, -204.4, 180], [146, -260, 270], [147.6, -310, 270], [60, -350, 180], [100, -351.6, 180], [20, -349.6, 180], [-20, -326, 150],
          [-131.6, -284.4, 90], [80, -330, 0], [124.6, -300, 270], [40, -372, 0], [102, -374, 0],
        ];
        const pole = raw(), lens = raw(); pole.tint = lin('#a9adb0');
        cyl(pole, 0, 0, 0, 0.13, 0.075, 10.4, 8); cyl(pole, 0, 0, 0, 0.24, 0.2, 0.6, 8, { top: true });
        tube(pole, [0, 10.1, 0], [0, 10.9, -1.2], 0.05, 5); tube(pole, [0, 10.9, -1.2], [0, 11.05, -2.5], 0.045, 5);
        pole.tint = lin('#8d9194'); box(pole, 0, 10.93, -2.85, 0.34, 0.16, 0.8, 0, 1, { bottom: true });
        quad(lens, [-0.13, 10.92, -3.15], [0.13, 10.92, -3.15], [0.13, 10.92, -2.65], [-0.13, 10.92, -2.65], [0, -1, 0]);
        const list = [];
        for (const [px,pz,dir] of ROAD_LIGHTS) {
          if (AUS.pieces.context.onDeck([px,pz])) continue;
          const site=AUS.roads.lampSite(px,pz,dir);
          if (!site) continue;
          const [x,z]=site,a=dir*PI/180;
          list.push({x,y:0,z,ry:-a});
          lampsSmall.push([x+Math.sin(a)*2.9,10.85,z-Math.cos(a)*2.9]);
        }
        group.add(kit.instances(toGeometry(pole), M.metal, list));
        const lm = kit.instances(toGeometry(lens), M.lamp, list); lm.castShadow = false; group.add(lm);
      }
      // glows: additive sprites, one draw call per size
      for (const [list, size, op] of [[lampsBig, 9, 0.9], [lampsSmall, 3.4, 0.8]]) {
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flat(), 3));
        const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: tGlow, size, sizeAttenuation: true, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
        pts.renderOrder = 6; group.add(pts);
      }

      /* ================================================================== trees
         Crowns found on the photo by color (tools-context/find-trees.js), plus the dark ones it missed, added by
         eye. A live oak is wider than tall: height 2.5 m plus 1.15 times the crown radius (assumed; the photo's
         tree shadows agree to within a couple of meters). */
      {
        const EXTRA = [[-63, -263, 5.2], [-67.5, -254.5, 5], [-73, -247, 4.6], [-80.5, -240, 5], [-88, -232.5, 4.6], [-106, -209, 5], [-128, -303, 4.4], [-127.5, -292, 3.6], [-117.5, -296.5, 3.6], [-110.5, -303.5, 4], [-103.5, -298.5, 3.8], [-33, -338, 5], [-33.5, -296.5, 4.8], [-45, -283, 6], [37, -300, 6.4], [30, -235, 5.4], [33, -223, 5]];
        const inside = (p) => footprints.some((f) => kit.inside(p, f));
        const all = TREES.concat(EXTRA.filter((e) => !TREES.some((t) => kit.dist(t, e) < (t[2] + e[2]) * 0.6))).filter((t) => !inside(t) && !pierSpots.some((p) => kit.dist(p, t) < 2));
        // Crowns stay off the garage access lot.
        const overLot = (x, z, radius) => x<-155 && x>-295 && z<-102 && z>-255 &&
          parking.lot.some((a,i)=>kit.segDist([x,z],a,parking.lot[(i+1)%parking.lot.length])<radius+1);
        if (LEAN) group.add(AUS.trees.buildLean(ctx, all.filter(([x, z, r]) => !overLot(x, z, r * 1.2)).map(([x, z, r]) => ({ x, z, r, shrub: r < 2.7 })), Infinity));
        else {
        const r = kit.rand(5);
        function crown(seed, blobs, cards) {
          const g = raw(), rr = kit.rand(seed), v = new V3();
          for (const [bx, by, bz, sx, sy, sz] of blobs) {
            const ico = new THREE.IcosahedronGeometry(1, 1), p = ico.attributes.position, base = g.p.length / 3, shade = 0.8 + rr() * 0.3;
            for (let i = 0; i < p.count; i++) {
              v.fromBufferAttribute(p, i);
              const k = 1 + 0.2 * Math.sin(v.x * 5.1 + seed) * Math.cos(v.y * 4.3 + seed * 2) + 0.13 * Math.sin(v.z * 7.7 + seed * 3 + v.x * 3);
              const x = bx + v.x * sx * k, y = by + v.y * sy * k, z = bz + v.z * sz * k, n = v.clone().add(new V3(0, 0.35, 0)).normalize();
              const light = (0.5 + 0.5 * Math.min(1, Math.max(0, y / 0.85))) * shade;
              g.tint = [light, light, light];
              vert(g, x, y, z, n.x, n.y, n.z, 0.02 + 0.46 * (0.5 + 0.42 * (x * 0.8 + z * 0.6)), 0.03 + 0.94 * (0.5 + 0.45 * (y - 0.45 + z * 0.5)));
            }
            for (let i = 0; i < p.count; i += 3) g.i.push(base + i, base + i + 1, base + i + 2);
          }
          g.tint = [0.95, 0.95, 0.95];
          for (let c = 0; c < cards; c++) {         // leafy tufts that break up the outline
            const a = rr() * 2 * PI, el = 0.1 + rr() * 1.1, d = 0.86 + rr() * 0.1, cx = Math.cos(a) * Math.cos(el) * d, cy = 0.42 + Math.sin(el) * 0.42, cz = Math.sin(a) * Math.cos(el) * d, s = 0.3 + rr() * 0.14;
            const t = new V3(-Math.sin(a), 0, Math.cos(a)), up = new V3(0, 1, 0).applyAxisAngle(t, (rr() - 0.5) * 1.2), q = (i, j) => [cx + t.x * s * i + up.x * s * j, cy + t.y * s * i + up.y * s * j, cz + t.z * s * i + up.z * s * j];
            quad(g, q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), [cx, 0.5, cz], [[0.52, 0.02], [0.98, 0.02], [0.98, 0.98], [0.52, 0.98]]);
          }
          return toGeometry(g);
        }
        const ring = (n, d, rad, y0, seed) => { const rr = kit.rand(seed), out = []; for (let k = 0; k < n; k++) { const a = (k / n) * 2 * PI + rr() * 0.5; out.push([Math.cos(a) * d, y0 + rr() * 0.1, Math.sin(a) * d, rad * (0.9 + rr() * 0.2), rad * 0.66, rad * (0.9 + rr() * 0.2)]); } return out; };
        const shapes = [
          crown(3, [[0, 0.5, 0, 0.62, 0.42, 0.62], ...ring(4, 0.46, 0.46, 0.36, 7), [0.08, 0.68, -0.05, 0.44, 0.28, 0.44]], 12),
          crown(9, [[0, 0.46, 0, 0.6, 0.4, 0.6], ...ring(4, 0.48, 0.44, 0.34, 19), [-0.1, 0.66, 0.08, 0.42, 0.3, 0.42]], 12),
          crown(14, [[0, 0.42, 0, 0.8, 0.42, 0.8], [0.3, 0.5, 0.2, 0.55, 0.36, 0.55]], 6),          // shrubs and young trees
        ];
        const trunk = raw(); trunk.tint = lin('#4b4037');
        cyl(trunk, 0, 0, 0, 0.14, 0.09, 1, 7);
        for (const [a, lean] of [[0.4, 0.55], [2.5, 0.6], [4.4, 0.5]]) tube(trunk, [0, 0.78, 0], [Math.cos(a) * lean, 1.45, Math.sin(a) * lean], 0.07, 5, 0.035);
        const lists = [[], [], []], trunks = [], tones = [[], [], []];
        const radii = shapes.map(AUS.roads.radius);
        for (const [x, z, R] of all) {
          const k = R < 2.7 ? 2 : r() < 0.5 ? 0 : 1, clear = k === 2 ? 0.15 : 1.6 + R * 0.22, hgt = (k === 2 ? 0.9 : 1.15) * R;
          const radius=R*1.04*radii[k];
          if (!AUS.roads.clear(x,z,radius)) continue;
          if (overLot(x,z,radius)) continue;
          lists[k].push({ x, y: clear, z, ry: r() * 6.28, sx: R * 1.04, sy: hgt / 0.92, sz: R * 1.04 });
          tones[k].push([0.78 + r() * 0.3, 0.84 + r() * 0.28, 0.72 + r() * 0.3]);
          if (k !== 2) trunks.push({ x, y: 0, z, ry: r() * 6.28, sx: R * 0.42, sy: clear + hgt * 0.42, sz: R * 0.42 });
        }
        // Reuse the airport foliage batches inside the four planted beds.
        for(const [x,z] of [[-233,-189],[-230,-184],[-254,-215],[-236,-164]]){
          lists[0].push({x,y:1.99,z,ry:r()*6,sx:1.8,sy:3.5,sz:1.8});
          tones[0].push([0.87,1.04,0.72]);
          trunks.push({x,y:0.16,z,sy:3.45,sx:1,sz:1});
        }
        shapes.forEach((g, k) => { if (!lists[k].length) return; const im = kit.instances(g, M.leaf, lists[k]); im.name="Roadside foliage"; tones[k].forEach((t, i) => im.setColorAt(i, new THREE.Color(t[0], t[1], t[2]))); group.add(im); });
        group.add(kit.instances(toGeometry(trunk), M.paint, trunks));
        }
      }

      /* ================================================================== cars
         Keep the parking lots and curbside stops separate from through traffic. */
      let drive;
      {
        function extrudeXY(g, prof, half, tints, capTint) {       // a side profile (x forward, y up) pulled across the car
          const n = prof.length;
          for (let i = 0; i < n; i++) { const a = prof[i], c = prof[(i + 1) % n]; if (!tints[i]) continue; g.tint = tints[i]; quad(g, [a[0], a[1], half], [a[0], a[1], -half], [c[0], c[1], -half], [c[0], c[1], half], [c[1] - a[1], -(c[0] - a[0]), 0]); }
          g.tint = capTint;
          const tris = THREE.ShapeUtils.triangulateShape(prof.map((p) => new THREE.Vector2(p[0], p[1])), []);
          for (const s of [-1, 1]) { const base = g.p.length / 3; for (const p of prof) vert(g, p[0], p[1], s * half, 0, 0, s, 0, 0); for (const t of tris) { const A = prof[t[0]], Bq = prof[t[1]], C = prof[t[2]], ccw = (Bq[0] - A[0]) * (C[1] - A[1]) - (Bq[1] - A[1]) * (C[0] - A[0]) > 0; if (ccw === s > 0) g.i.push(base + t[0], base + t[1], base + t[2]); else g.i.push(base + t[0], base + t[2], base + t[1]); } }
        }
        const body = [1, 1, 1], glass = [0.05, 0.065, 0.08], dark = [0.03, 0.03, 0.035], trim = [0.16, 0.16, 0.17];
        function wheels(g, xs, half, rad) {
          for (const x of xs) for (const s of [-1, 1]) {
            g.tint = dark; tube(g, [x, rad, s * (half - 0.24)], [x, rad, s * (half + 0.02)], rad, 10);
            const base = g.p.length / 3; vert(g, x, rad, s * (half + 0.02), 0, 0, s, 0, 0);
            for (let k = 0; k <= 10; k++) { const a = (k / 10) * 2 * PI; g.tint = k % 2 ? trim : [0.3, 0.3, 0.31]; vert(g, x + Math.cos(a) * rad * 0.62, rad + Math.sin(a) * rad * 0.62, s * (half + 0.025), 0, 0, s, 0, 0); }
            for (let k = 0; k < 10; k++) { if (s > 0) g.i.push(base, base + 1 + k, base + 2 + k); else g.i.push(base, base + 2 + k, base + 1 + k); }
          }
        }
        function car(lower, cabin, cabinTints, half, cabHalf, wheelX, rad, extra) {
          const g = raw();
          extrudeXY(g, lower, half, lower.map((_, i) => (i === 0 ? dark : body)), body);
          extrudeXY(g, cabin, cabHalf, cabinTints, glass);
          wheels(g, wheelX, half, rad);
          if (extra) extra(g);
          return toGeometry(g);
        }
        const lights = (g, xf, xr, half, y) => { g.tint = [1.5, 1.45, 1.3]; for (const s of [-1, 1]) quad(g, [xf, y, s * (half - 0.42)], [xf, y, s * (half - 0.08)], [xf, y + 0.14, s * (half - 0.08)], [xf, y + 0.14, s * (half - 0.42)], [1, 0, 0]); g.tint = [1.2, 0.08, 0.06]; for (const s of [-1, 1]) quad(g, [xr, y + 0.06, s * (half - 0.42)], [xr, y + 0.06, s * (half - 0.06)], [xr, y + 0.2, s * (half - 0.06)], [xr, y + 0.2, s * (half - 0.42)], [-1, 0, 0]); };
        const shapes = {
          sedan: car([[-2.3, 0.26], [2.28, 0.26], [2.36, 0.6], [2.24, 0.8], [1.02, 0.94], [-1.56, 0.96], [-2.3, 0.9], [-2.36, 0.56]], [[-1.56, 0.95], [1.02, 0.93], [0.32, 1.42], [-0.96, 1.42]], [null, glass, body, glass], 0.9, 0.76, [1.42, -1.4], 0.33, (g) => lights(g, 2.37, -2.37, 0.9, 0.62)),
          suv: car([[-2.36, 0.32], [2.34, 0.32], [2.42, 0.7], [2.3, 0.98], [1.16, 1.1], [-2.36, 1.1], [-2.42, 0.62]], [[-2.32, 1.09], [1.16, 1.09], [0.52, 1.72], [-2.16, 1.72]], [null, glass, body, glass], 0.95, 0.84, [1.46, -1.46], 0.38, (g) => lights(g, 2.43, -2.43, 0.95, 0.74)),
          pickup: car([[-2.8, 0.38], [2.78, 0.38], [2.86, 0.78], [2.74, 1.04], [1.56, 1.14], [-2.8, 1.14], [-2.86, 0.68]], [[-0.34, 1.13], [1.56, 1.13], [1.0, 1.8], [-0.28, 1.8]], [null, glass, body, glass], 0.98, 0.88, [1.78, -1.7], 0.4, (g) => { lights(g, 2.87, -2.87, 0.98, 0.8); g.tint = [0.1, 0.1, 0.11]; quad(g, [-2.7, 1.15, 0.82], [-0.5, 1.15, 0.82], [-0.5, 1.15, -0.82], [-2.7, 1.15, -0.82], [0, 1, 0]); }),
          van: car([[-2.9, 0.36], [2.66, 0.36], [2.86, 0.8], [2.76, 1.2], [2.3, 1.24], [-2.9, 1.24]], [[-2.88, 1.23], [2.3, 1.23], [1.84, 2.12], [-2.88, 2.12]], [null, glass, body, body], 1.0, 0.98, [1.7, -1.7], 0.38, (g) => { lights(g, 2.87, -2.91, 1.0, 0.86); g.tint = body; for (const s of [-1, 1]) quad(g, [-2.86, 1.24, s * 0.985], [1.2, 1.24, s * 0.985], [1.2, 2.1, s * 0.985], [-2.86, 2.1, s * 0.985], [0, 0, s]); }),
        };
        const darks = ['#0d0e10', '#17191c', '#1f2226', '#241d1a', '#121c27', '#2a2c2f'], r = kit.rand(8), lists = { sedan: [], suv: [], pickup: [], van: [] }, cols = { sedan: [], suv: [], pickup: [], van: [] };
        const parkPaint=kit.rand(4005);
        const place = (x, z, hdg, rgb, long) => {
          const lum = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2], sat = Math.max(...rgb) - Math.min(...rgb), col = new THREE.Color();
          if (lum < 74 && sat < 40) col.set(darks[(r() * darks.length) | 0]);
          else if (lum > 168 && sat < 40) col.set(r() < 0.7 ? '#e9e9e5' : '#c6c9cc');
          else if (sat < 26) col.set(lum > 128 ? '#b9bcbf' : r() < 0.5 ? '#8c9094' : '#6d7175');
          else col.setRGB(Math.min(1, (rgb[0] / 255) * 1.05), Math.min(1, (rgb[1] / 255) * 1.02), Math.min(1, rgb[2] / 255), THREE.SRGBColorSpace);
          const kind = long ? (lum > 150 ? 'van' : 'pickup') : r() < 0.46 ? 'sedan' : r() < 0.8 ? 'suv' : r() < 0.6 ? 'pickup' : 'sedan';
          lists[kind].push({ x, y: 0, z, ry: PI / 2 - ((hdg + (r() < 0.5 ? 180 : 0)) * PI) / 180, sx: 0.96 + r() * 0.06, sy: 0.97 + r() * 0.06 });
          if(AUS.fleet?.ready){
            const car=lists[kind].pop();
            AUS.fleet.park(x,car.y,z,car.ry,{kind:long?'pickup':'car',color:col,rng:parkPaint,stall:[5.7,2.4]});
          }else cols[kind].push(col);
        };
        // Landside owns the entire rental garage and its parking rows.
        const lots=ctx.field.parking.map(l=>l.p).concat(ctx.data?.parking||[]);
        for(const c of CARS)if(c[1]>-393 && lots.some(r=>kit.inside(c,r)) &&
          AUS.roads.clear(c[0],c[1],2.5) && !kit.inside(c,garage) && !kit.inside(c,redGarage) &&
          !(c[0]>-273 && c[0]<-175 && c[1]>-227 && c[1]<-145)) place(c[0], c[1], c[2], [c[3], c[4], c[5]], c[6]);
        const traffic=[], rng=kit.rand(815), fleet=AUS.fleet?.ready ? AUS.fleet : null;
        for (const route of publicTraffic(kit,ctx.field.roads,ctx.cityTraffic)) {
          for (let i=0;i<route.count;i++) {
            const d=route.phase(i);
            traffic.push({route,d,id:fleet?.moving({kind:route.garage||route.spiral||route.rental?'small':'car',rng})});
          }
        }
        // Light 3D reuses one of the parking lot meshes for all moving cars.
        const mesh=fleet ? null : kit.instances(shapes.sedan,M.car,traffic);
        // Soft contact under cars on both levels, including in canopy shade.
        // One instanced draw, independent of shadow quality.
        const fade=kit.canvasTexture(64,32,g=>{
          const shade=g.createRadialGradient(0,0,0.25,0,0,1);
          shade.addColorStop(0,'rgba(10,13,20,0.65)');
          shade.addColorStop(0.66,'rgba(10,13,20,0.43)');
          shade.addColorStop(1,'rgba(10,13,20,0)');
          g.translate(32,16); g.scale(32,16); g.fillStyle=shade; g.fillRect(-1,-1,2,2);
        });
        const contact=new THREE.InstancedMesh(new THREE.PlaneGeometry(6.6,2.95).rotateX(-PI/2),
          new THREE.MeshBasicMaterial({map:fade,transparent:true,depthWrite:false}),
          traffic.filter(car=>car.route.arrival || car.route.departure).length);
        contact.name='Terminal traffic shadows';
        contact.frustumCulled=false;
        group.add(contact);
        const transform=new THREE.Object3D();
        if (mesh) {
          mesh.name='Terminal road traffic';
          mesh.frustumCulled=false;
          traffic.forEach((c,i)=>mesh.setColorAt(i,cols.sedan[i%cols.sedan.length]));
          group.add(mesh);
        }
        drive=dt=>{
          let slot=0;
          for (let i=0;i<traffic.length;i++) {
            const car=traffic[i], {route}=car;
            car.d=(car.d+dt)%route.period;
            const [x,y,z,yaw,pitch]=route.pose(route.distance(car.d));
            if(route.arrival || route.departure){
              transform.position.set(x,y+0.018,z);
              transform.rotation.set(0,yaw,pitch,'YZX');
              transform.updateMatrix();
              contact.setMatrixAt(slot++,transform.matrix);
            }
            if (fleet) fleet.pose(car.id,x,y,z,yaw,pitch);
            else {
              transform.position.set(x,y,z);
              transform.rotation.set(0,yaw,pitch,'YZX');
              transform.updateMatrix();
              mesh.setMatrixAt(i,transform.matrix);
            }
          }
          contact.instanceMatrix.needsUpdate=true;
          if (mesh) mesh.instanceMatrix.needsUpdate=true;
        };
        drive(0);
        for (const k of Object.keys(shapes)) { if (!lists[k].length) continue; const im = kit.instances(shapes[k], M.car, lists[k]); cols[k].forEach((c, i) => im.setColorAt(i, c)); group.add(im); }
      }

      /* ================================================================== out on the airfield */
      let sock = null;
      {
        // the lighted wind cone on its pad between the parallel taxiway and the runway: the orange sock and its
        // shadow 5 m north of it are on the photo at (368, 100). An L-807 style cone on a 5 m hinged pole (assumed
        // from that shadow), four floodlights over the top.
        const wx = 368.3, wz = 100.5, H = 5.0;
        tint(B.paint, '#e8641c'); cyl(B.paint, wx, 0, wz, 0.09, 0.07, H, 8);
        tint(B.concrete, '#c9c4b9'); cyl(B.concrete, wx, 0, wz, 0.4, 0.4, 0.25, 10, { top: true });
        tint(B.metal, '#9da1a4');
        for (let k = 0; k < 4; k++) { const a = (k * PI) / 2 + PI / 4; tube(B.metal, [wx, H + 0.1, wz], [wx + Math.cos(a) * 0.8, H + 0.95, wz + Math.sin(a) * 0.8], 0.02, 4); box(B.metal, wx + Math.cos(a) * 0.8, H + 0.9, wz + Math.sin(a) * 0.8, 0.16, 0.1, 0.16); lampsSmall.push([wx + Math.cos(a) * 0.8, H + 0.85, wz + Math.sin(a) * 0.8]); }
        tint(B.paint, '#c22a1e'); box(B.paint, wx, H + 0.95, wz, 0.12, 0.16, 0.12);
        sock = new THREE.Group(); sock.position.set(wx, H - 0.35, wz);
        const sg = raw(), seg = 12, parts = 6, len = 3.6;       // a 12 ft cone, 0.9 m throat
        for (let j = 0; j <= parts; j++) for (let i = 0; i <= seg; i++) { const a = (i / seg) * 2 * PI, rad = 0.45 - 0.22 * (j / parts), x = 0.25 + (len * j) / parts, sag = -0.11 * Math.pow(j / parts, 2) * len * 0.4; vert(sg, x, Math.cos(a) * rad + sag, Math.sin(a) * rad, 0, Math.cos(a), Math.sin(a), j / parts, i / seg); }
        for (let j = 0; j < parts; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, c = a + seg + 1; sg.i.push(a, c, a + 1, a + 1, c, c + 1); }
        const sm = kit.mesh(toGeometry(sg), M.sock, sock);
        sm.name = 'windsock';
        const ringG = raw(); ringG.tint = lin('#9da1a4'); for (let i = 0; i < 12; i++) { const a0 = (i / 12) * 2 * PI, a1 = ((i + 1) / 12) * 2 * PI; tube(ringG, [0.25, Math.cos(a0) * 0.45, Math.sin(a0) * 0.45], [0.25, Math.cos(a1) * 0.45, Math.sin(a1) * 0.45], 0.015, 4); } tube(ringG, [0, 0, 0], [0.25, 0.45, 0], 0.015, 4); tube(ringG, [0, 0, 0], [0.25, -0.45, 0], 0.015, 4);
        kit.mesh(toGeometry(ringG), M.metal, sock);
        group.add(sock);

        // the glide slope station east of the runway: a 3.5 m shelter (3 m shadow) and the antenna mast (14 m
        // shadow with two crossbars showing), on the pad the photo shows at (572, 160)
        tint(B.paint, '#e6e4dc'); box(B.paint, 572.7, 0.2, 163, 3.5, 2.6, 3.8, 0, 1, { top: tint(B.seam, '#f0efea') });
        tint(B.concrete, '#c4beb3'); box(B.concrete, 572.7, 0, 163, 4.1, 0.2, 4.4, 0, 3);
        tint(B.paint, '#8e9295'); box(B.paint, 572.7, 0.5, 165.02, 0.9, 2.0, 0.06); box(B.paint, 574.6, 0.4, 162.2, 0.5, 0.9, 0.9); box(B.paint, 577.5, 0, 175, 1.2, 1.3, 1.2);
        const mx = 572.3, mz = 157;
        for (let k = 0; k < 7; k++) { tint(B.paint, k % 2 ? '#eeece6' : '#d2452c'); for (const [dx, dz] of [[-0.3, -0.26], [0.3, -0.26], [0, 0.3]]) tube(B.paint, [mx + dx, k * 2, mz + dz], [mx + dx, k * 2 + 2, mz + dz], 0.035, 4); const y = k * 2 + 1; tube(B.paint, [mx - 0.3, y - 1, mz - 0.26], [mx + 0.3, y + 1, mz - 0.26], 0.02, 3); tube(B.paint, [mx + 0.3, y - 1, mz - 0.26], [mx, y + 1, mz + 0.3], 0.02, 3); tube(B.paint, [mx, y - 1, mz + 0.3], [mx - 0.3, y + 1, mz - 0.26], 0.02, 3); }
        tint(B.paint, '#e8e6df'); for (const y of [4.4, 8.7, 13.0]) { box(B.paint, mx - 1.1, y, mz, 1.7, 0.5, 0.12, PI / 2); tube(B.paint, [mx - 1.1, y + 0.25, mz], [mx - 0.3, y + 0.25, mz], 0.025, 4); }
        tint(B.paint, '#c22a1e'); box(B.paint, mx, 14, mz, 0.14, 0.2, 0.14); lampsSmall.push([mx, 14.2, mz]);
      }

      /* ------------------------------------------------------------------ one mesh per material */
      for (const b of buckets) {
        if (!b.i.length) continue;
        const m = new THREE.Mesh(toGeometry(b), b.material);
        m.castShadow = b.cast; m.receiveShadow = b.receive; m.renderOrder = b.order;
        group.add(m);
      }

      group.userData.wind = time => {
        if (!sock) return;
        const w=AUS.wind;
        const speed=w ? w.speed + (w.gust-w.speed)*(.5+.5*Math.sin(time*.43)) : 15;
        const sway=w?.variable ? .85 : .16;
        sock.rotation.y = (w?.angle??PI/2) + Math.sin(time*.5)*sway + Math.sin(time*1.7)*.05;
        sock.rotation.z = -.07 - Math.max(0,1-speed/15)*1.18 + Math.sin(time*2.3)*.03;
      };
      return { update(dt,time) { drive(dt); group.userData.wind(time); } };
    },
  };
})();
